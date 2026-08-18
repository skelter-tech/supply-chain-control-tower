import type { TransferProposal } from '../../domain/entities'
import { aggregateDemandBySku } from '../../domain/metrics/demandAggregation'
import type { World } from '../../data/repositories/worldRepository'
import { allocateTransfers } from '../../optimization/allocation/allocateTransfers'
import { calculateAvgDailyDemandForNode } from '../../optimization/constraints/networkDonorSurplus'
import { generateDemandRealization, type DemandRealization } from '../demand/demandRealization'
import { simulateHorizon, type SimulationResult } from '../engine/simulateHorizon'
import { buildStoreReplenishmentArrivals } from '../inbound/storeReplenishment'
import { buildExposureReport } from '../exposure/buildExposureReport'
import type { ExposureReport } from '../exposure/exposureRecord'
import { applyAcceptedTransfersToInventory, buildTransferArrivals } from './recommendedPlan'

export type ScenarioComparisonResult = {
  demandRealization: DemandRealization
  doNothing: SimulationResult
  exposure: ExposureReport
  proposals: TransferProposal[]
  acceptedProposals: TransferProposal[]
  recommendedPlan: SimulationResult
}

/**
 * Pipeline completo M2 → M7 a partir de um `World` já gerado (M1): demanda
 * realizada compartilhada, reposição de rotina CD→loja (sensível à
 * disrupção — é o que dá efeito causal real ao "Do Nothing"), exposição,
 * alocação de transferências e o branch "Recommended Plan". Única fonte de
 * verdade do pipeline — usada tanto pela UI (M6) quanto por todos os
 * testes de integração, pra nunca divergir.
 */
export function runScenarioComparison(world: World, horizonHours: number): ScenarioComparisonResult {
  const { seed } = world
  const startAt = world.disruption.occurredAt
  const disruptionDelayHours = world.disruption.delayHours

  const demandRealization = generateDemandRealization(world.demandProfiles, seed, startAt, horizonHours)

  const dcIds = new Set(world.distributionCenters.map((dc) => dc.id))
  const demandProfileByNodeSku = new Map(world.demandProfiles.map((p) => [`${p.nodeId}::${p.sku}`, p] as const))
  const demandAggregateBySku = aggregateDemandBySku(world.demandProfiles)
  const avgDailyDemandByNodeSku = (nodeId: string, sku: string): number =>
    calculateAvgDailyDemandForNode(nodeId, sku, dcIds, demandProfileByNodeSku, demandAggregateBySku)

  const doNothingReplenishment = buildStoreReplenishmentArrivals({
    stores: world.stores,
    distributionCenters: world.distributionCenters,
    inventoryPositions: world.inventoryPositions,
    inboundOrders: world.inboundOrders,
    disruptionDelayHours,
    startAt,
    avgDailyDemandByNodeSku,
  })

  const doNothing = simulateHorizon({
    seed,
    startAt,
    horizonHours,
    inventoryPositions: world.inventoryPositions,
    inboundOrders: world.inboundOrders,
    demandRealization,
    disruptionDelayHours,
    products: world.products,
    extraArrivals: doNothingReplenishment,
  })

  const exposure = buildExposureReport({
    simulation: doNothing,
    abcClassification: world.abcClassification,
    promotions: world.promotions,
    inventoryPositions: world.inventoryPositions,
    horizonHours,
  })

  const proposals = allocateTransfers({
    exposureRecords: exposure.records,
    products: world.products,
    stores: world.stores,
    distributionCenters: world.distributionCenters,
    inventoryPositions: world.inventoryPositions,
    demandProfiles: world.demandProfiles,
    horizonHours,
  })
  const acceptedProposals = proposals.filter((p) => p.feasible)

  const adjustedPositions = applyAcceptedTransfersToInventory(world.inventoryPositions, acceptedProposals)
  const recommendedPlanReplenishment = buildStoreReplenishmentArrivals({
    stores: world.stores,
    distributionCenters: world.distributionCenters,
    inventoryPositions: adjustedPositions,
    inboundOrders: world.inboundOrders,
    disruptionDelayHours,
    startAt,
    avgDailyDemandByNodeSku,
  })

  const recommendedPlan = simulateHorizon({
    seed,
    startAt,
    horizonHours,
    inventoryPositions: adjustedPositions,
    inboundOrders: world.inboundOrders,
    demandRealization,
    disruptionDelayHours,
    products: world.products,
    extraArrivals: [...buildTransferArrivals(acceptedProposals), ...recommendedPlanReplenishment],
  })

  return { demandRealization, doNothing, exposure, proposals, acceptedProposals, recommendedPlan }
}
