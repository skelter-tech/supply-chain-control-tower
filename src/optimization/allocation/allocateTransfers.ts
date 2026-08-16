import type { DemandProfile, DistributionCenter, InventoryPosition, Product, Store, TransferProposal } from '../../domain/entities'
import { aggregateDemandBySku } from '../../domain/metrics/demandAggregation'
import { calculateNetworkDistance, estimateTransferLeadTimeHours } from '../../domain/metrics/networkDistance'
import { calculateHandlingCost, calculateTransportCost } from '../../domain/metrics/transferCost'
import { calculateNetTransferBenefit } from '../../domain/metrics/transferBenefit'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import { calculateCoverageHours, calculateDonorMinimumUnits, calculateDonorSurplus } from '../constraints/donorSurplus'
import { evaluateTransferFeasibility } from '../constraints/evaluateTransferFeasibility'

export type AllocateTransfersParams = {
  exposureRecords: ExposureRecord[]
  products: Product[]
  stores: Store[]
  distributionCenters: DistributionCenter[]
  inventoryPositions: InventoryPosition[]
  demandProfiles: DemandProfile[]
  horizonHours: number
}

type NodeInfo = { x: number; y: number; throughputCapacityUnitsPerHour: number | null }

function positionKey(nodeId: string, sku: string): string {
  return `${nodeId}::${sku}`
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

type CandidateEvaluation = {
  sourceNodeId: string
  distance: number
  leadTimeHours: number
  roundedUnits: number
  transportCost: number
  handlingCost: number
  expectedAvoidedLostSales: number
  expectedMarginPreserved: number
  netBenefit: number
  feasible: boolean
  rejectionReasons: string[]
  sourcePostTransferCoverageHours: number
}

function isBetterCandidate(a: CandidateEvaluation, b: CandidateEvaluation): boolean {
  if (a.feasible !== b.feasible) {
    return a.feasible
  }
  return a.netBenefit > b.netBenefit
}

/**
 * Heurística de alocação explicável (docs/ARCHITECTURE.md, seção 13):
 * ranqueia recipientes por prioridade (a ordem já vem de buildExposureReport,
 * por Operational Risk Score), calcula o melhor doador viável para cada um,
 * e deduz o excedente alocado antes de seguir pro próximo recipiente — é
 * isso que produz LOW_PRIORITY quando um doador já foi "gasto" por um
 * recipiente de maior risco.
 *
 * Não é min-cost flow: é first-fit-melhor-benefício por prioridade. Mais
 * simples, testável e auditável — "heurística correta e testada >
 * sofisticação matemática frágil" (seção 13).
 */
export function allocateTransfers(params: AllocateTransfersParams): TransferProposal[] {
  const { exposureRecords, products, stores, distributionCenters, inventoryPositions, demandProfiles, horizonHours } =
    params

  const nodeInfoById = new Map<string, NodeInfo>()
  for (const store of stores) {
    nodeInfoById.set(store.id, { x: store.x, y: store.y, throughputCapacityUnitsPerHour: null })
  }
  const dcIds = new Set(distributionCenters.map((dc) => dc.id))
  for (const dc of distributionCenters) {
    nodeInfoById.set(dc.id, {
      x: dc.x,
      y: dc.y,
      throughputCapacityUnitsPerHour: dc.throughputCapacityUnitsPerHour,
    })
  }

  const productsBySku = new Map(products.map((p) => [p.sku, p] as const))
  const positionsByNodeSku = new Map(inventoryPositions.map((p) => [positionKey(p.nodeId, p.sku), p] as const))
  const demandProfileByNodeSku = new Map(demandProfiles.map((p) => [positionKey(p.nodeId, p.sku), p] as const))
  const demandAggregateBySku = aggregateDemandBySku(demandProfiles)

  function avgDailyDemandFor(nodeId: string, sku: string): number {
    if (dcIds.has(nodeId)) {
      return demandAggregateBySku.get(sku)?.totalAvgDailyDemand ?? 0
    }
    return demandProfileByNodeSku.get(positionKey(nodeId, sku))?.avgDailyDemand ?? 0
  }

  const originalSurplusByKey = new Map<string, number>()
  const remainingSurplusByKey = new Map<string, number>()
  for (const position of inventoryPositions) {
    const surplus = calculateDonorSurplus({
      onHand: position.onHand,
      reserved: position.reserved,
      safetyStock: position.safetyStock,
      avgDailyDemand: avgDailyDemandFor(position.nodeId, position.sku),
    })
    const key = positionKey(position.nodeId, position.sku)
    originalSurplusByKey.set(key, surplus)
    remainingSurplusByKey.set(key, surplus)
  }

  const proposals: TransferProposal[] = []
  const acceptedRouteKeys = new Set<string>()
  let sequence = 0

  for (const record of exposureRecords) {
    const product = productsBySku.get(record.sku)
    const recipientInfo = nodeInfoById.get(record.nodeId)
    if (!product || !recipientInfo) {
      continue
    }

    const candidateNodeIds = [...nodeInfoById.keys()].filter(
      (nodeId) => nodeId !== record.nodeId && positionsByNodeSku.has(positionKey(nodeId, record.sku)),
    )
    if (candidateNodeIds.length === 0) {
      continue
    }

    let best: CandidateEvaluation | null = null

    for (const sourceNodeId of candidateNodeIds) {
      const sourceInfo = nodeInfoById.get(sourceNodeId)
      const sourcePosition = positionsByNodeSku.get(positionKey(sourceNodeId, record.sku))
      if (!sourceInfo || !sourcePosition) {
        continue
      }

      const key = positionKey(sourceNodeId, record.sku)
      const originalSurplus = originalSurplusByKey.get(key) ?? 0
      const remainingSurplus = remainingSurplusByKey.get(key) ?? 0

      const distance = calculateNetworkDistance(sourceInfo, recipientInfo)
      const leadTimeHours = estimateTransferLeadTimeHours(distance)

      const rawUnits = Math.max(0, Math.min(record.lostSalesUnits, remainingSurplus))
      const roundedUnits = Math.floor(rawUnits / product.casePack) * product.casePack

      const transportCost = calculateTransportCost(distance)
      const handlingCost = calculateHandlingCost(roundedUnits)
      const expectedAvoidedLostSales = Math.min(roundedUnits, record.lostSalesUnits)
      const expectedMarginPreserved = expectedAvoidedLostSales * product.unitMargin
      const netBenefit = calculateNetTransferBenefit({ expectedMarginPreserved, transportCost, handlingCost })

      const sourceAvgDailyDemand = avgDailyDemandFor(sourceNodeId, record.sku)
      const donorMinimumRequiredUnits = calculateDonorMinimumUnits(sourcePosition.safetyStock, sourceAvgDailyDemand)
      const sourceAvailable = Math.max(0, sourcePosition.onHand - sourcePosition.reserved)
      const donorAvailableAfterTransfer = sourceAvailable - roundedUnits

      const capacityLimit =
        sourceInfo.throughputCapacityUnitsPerHour ?? recipientInfo.throughputCapacityUnitsPerHour ?? null

      const routeKey = `${sourceNodeId}::${record.nodeId}::${record.sku}`
      const isDuplicate = acceptedRouteKeys.has(routeKey)

      const { feasible, rejectionReasons } = evaluateTransferFeasibility({
        originalDonorSurplus: originalSurplus,
        remainingDonorSurplus: remainingSurplus,
        roundedUnits,
        leadTimeHours,
        horizonHours,
        netBenefit,
        capacityLimit,
        donorAvailableAfterTransfer,
        donorMinimumRequiredUnits,
        isDuplicate,
      })

      const candidate: CandidateEvaluation = {
        sourceNodeId,
        distance,
        leadTimeHours,
        roundedUnits,
        transportCost,
        handlingCost,
        expectedAvoidedLostSales,
        expectedMarginPreserved,
        netBenefit,
        feasible,
        rejectionReasons,
        sourcePostTransferCoverageHours: calculateCoverageHours(donorAvailableAfterTransfer, sourceAvgDailyDemand),
      }

      if (!best || isBetterCandidate(candidate, best)) {
        best = candidate
      }
    }

    if (!best) {
      continue
    }

    const recipientPosition = positionsByNodeSku.get(positionKey(record.nodeId, record.sku))
    const recipientAvailable = recipientPosition ? Math.max(0, recipientPosition.onHand - recipientPosition.reserved) : 0
    const destinationAvgDailyDemand = avgDailyDemandFor(record.nodeId, record.sku)
    const destinationPostTransferCoverageHours = calculateCoverageHours(
      recipientAvailable + best.roundedUnits,
      destinationAvgDailyDemand,
    )

    sequence += 1
    proposals.push({
      id: `XFER-${String(sequence).padStart(4, '0')}`,
      sku: record.sku,
      sourceNodeId: best.sourceNodeId,
      destinationNodeId: record.nodeId,
      units: best.roundedUnits,
      distanceEquivalent: round2(best.distance),
      transportCost: round2(best.transportCost),
      handlingCost: round2(best.handlingCost),
      expectedAvoidedLostSales: best.expectedAvoidedLostSales,
      expectedMarginPreserved: round2(best.expectedMarginPreserved),
      sourcePostTransferCoverageHours: round2(best.sourcePostTransferCoverageHours),
      destinationPostTransferCoverageHours: round2(destinationPostTransferCoverageHours),
      feasible: best.feasible,
      rejectionReasons: best.rejectionReasons,
    })

    if (best.feasible) {
      const key = positionKey(best.sourceNodeId, record.sku)
      remainingSurplusByKey.set(key, (remainingSurplusByKey.get(key) ?? 0) - best.roundedUnits)
      acceptedRouteKeys.add(`${best.sourceNodeId}::${record.nodeId}::${record.sku}`)
    }
  }

  return proposals
}
