import type { InventoryPosition, Promotion } from '../../domain/entities'
import type { AbcClassificationResult } from '../../domain/metrics/abcClassification'
import { calculateOperationalRiskScore } from '../../domain/metrics/operationalRiskScore'
import type { SimulationResult } from '../engine/simulateHorizon'
import type { ExposureRecord, ExposureReport } from './exposureRecord'

export type BuildExposureReportParams = {
  simulation: Pick<SimulationResult, 'nodeSkuOutcomes'>
  abcClassification: AbcClassificationResult[]
  promotions: Promotion[]
  inventoryPositions: InventoryPosition[]
  horizonHours: number
}

function positionKey(nodeId: string, sku: string): string {
  return `${nodeId}::${sku}`
}

function freeSurplus(position: InventoryPosition): number {
  return Math.max(0, position.onHand - position.reserved - position.safetyStock)
}

/**
 * Constrói a exposição (docs/ARCHITECTURE.md, seção 18.3): quais SKU-loja
 * estão de fato em risco segundo a simulação "Do Nothing" (M2), com classe
 * ABC, exposição a promoção, margem em risco e Operational Risk Score.
 * Só entram registros com ruptura real (lostSalesUnits > 0) — não é uma
 * previsão, é a leitura estruturada do que a simulação já mostrou.
 */
export function buildExposureReport(params: BuildExposureReportParams): ExposureReport {
  const { simulation, abcClassification, promotions, inventoryPositions, horizonHours } = params

  const abcBySku = new Map(abcClassification.map((r) => [r.sku, r.class] as const))

  const activePromoStoreSkus = new Set<string>()
  for (const promo of promotions) {
    for (const storeId of promo.storeIds) {
      activePromoStoreSkus.add(positionKey(storeId, promo.sku))
    }
  }

  const positionByNodeSku = new Map(
    inventoryPositions.map((p) => [positionKey(p.nodeId, p.sku), p] as const),
  )

  const surplusBySku = new Map<string, number>()
  for (const position of inventoryPositions) {
    surplusBySku.set(position.sku, (surplusBySku.get(position.sku) ?? 0) + freeSurplus(position))
  }

  const atRiskOutcomes = simulation.nodeSkuOutcomes.filter(
    (o) => o.lostSalesUnits > 0 && o.firstStockoutHour !== null,
  )

  const affectedStoreCountBySku = new Map<string, number>()
  for (const outcome of atRiskOutcomes) {
    const stores = new Set(
      atRiskOutcomes.filter((o) => o.sku === outcome.sku).map((o) => o.nodeId),
    )
    affectedStoreCountBySku.set(outcome.sku, stores.size)
  }

  const records: ExposureRecord[] = atRiskOutcomes.map((outcome) => {
    const abcClass = abcBySku.get(outcome.sku) ?? 'C'
    const hasActivePromotion = activePromoStoreSkus.has(positionKey(outcome.nodeId, outcome.sku))
    const ownPosition = positionByNodeSku.get(positionKey(outcome.nodeId, outcome.sku))
    const ownSurplus = ownPosition ? freeSurplus(ownPosition) : 0
    const networkSurplusForSku = Math.max(0, (surplusBySku.get(outcome.sku) ?? 0) - ownSurplus)
    const affectedStoreCountForSku = affectedStoreCountBySku.get(outcome.sku) ?? 1

    const operationalRiskScore = calculateOperationalRiskScore({
      firstStockoutHour: outcome.firstStockoutHour as number,
      horizonHours,
      abcClass,
      hasActivePromotion,
      marginAtRisk: outcome.lostGrossMargin,
      affectedStoreCountForSku,
      networkSurplusForSku,
    })

    return {
      nodeId: outcome.nodeId,
      sku: outcome.sku,
      abcClass,
      firstStockoutHour: outcome.firstStockoutHour as number,
      lostSalesUnits: outcome.lostSalesUnits,
      lostRevenue: outcome.lostRevenue,
      marginAtRisk: outcome.lostGrossMargin,
      hasActivePromotion,
      operationalRiskScore,
    }
  })

  const impactedSkus = new Set(records.map((r) => r.sku))
  const impactedStores = new Set(records.map((r) => r.nodeId))
  const campaignSensitiveSkus = new Set(records.filter((r) => r.hasActivePromotion).map((r) => r.sku))
  const totalMarginAtRisk = Math.round(records.reduce((sum, r) => sum + r.marginAtRisk, 0) * 100) / 100
  const earliestStockoutHour = records.reduce<number | null>((earliest, r) => {
    if (earliest === null) return r.firstStockoutHour
    return Math.min(earliest, r.firstStockoutHour)
  }, null)

  return {
    records: records.sort((a, b) => b.operationalRiskScore - a.operationalRiskScore),
    summary: {
      impactedSkuCount: impactedSkus.size,
      impactedStoreCount: impactedStores.size,
      campaignSensitiveSkuCount: campaignSensitiveSkus.size,
      totalMarginAtRisk,
      earliestStockoutHour,
    },
  }
}
