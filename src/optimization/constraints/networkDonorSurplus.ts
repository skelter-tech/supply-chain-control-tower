import type { DemandProfile, InventoryPosition } from '../../domain/entities'
import { aggregateDemandBySku, type SkuDemandAggregate } from '../../domain/metrics/demandAggregation'
import { calculateDonorSurplus } from './donorSurplus'

function positionKey(nodeId: string, sku: string): string {
  return `${nodeId}::${sku}`
}

/**
 * Demanda média diária "efetiva" de um nó pra fins de proteção de doador.
 * Loja: sua própria DemandProfile. CD: demanda agregada de toda a rede pro
 * SKU (um CD não vende direto ao consumidor, mas seu buffer é consumido na
 * mesma velocidade da demanda de rede que ele sustenta).
 */
export function calculateAvgDailyDemandForNode(
  nodeId: string,
  sku: string,
  dcIds: ReadonlySet<string>,
  demandProfileByNodeSku: ReadonlyMap<string, DemandProfile>,
  demandAggregateBySku: ReadonlyMap<string, SkuDemandAggregate>,
): number {
  if (dcIds.has(nodeId)) {
    return demandAggregateBySku.get(sku)?.totalAvgDailyDemand ?? 0
  }
  return demandProfileByNodeSku.get(positionKey(nodeId, sku))?.avgDailyDemand ?? 0
}

export type NetworkDonorSurplus = {
  surplusByNodeSku: Map<string, number>
  demandProfileByNodeSku: Map<string, DemandProfile>
  demandAggregateBySku: Map<string, SkuDemandAggregate>
}

/**
 * Excedente de doador (FORMULA_DONOR_SURPLUS_V1) pra toda posição de
 * inventário da rede de uma vez. Usado tanto por `allocateTransfers` (M4)
 * quanto pelo Supply Agent (M5) — mesma fonte de verdade, duas leituras.
 */
export function calculateNetworkDonorSurplus(
  inventoryPositions: InventoryPosition[],
  demandProfiles: DemandProfile[],
  dcIds: ReadonlySet<string>,
): NetworkDonorSurplus {
  const demandProfileByNodeSku = new Map(demandProfiles.map((p) => [positionKey(p.nodeId, p.sku), p] as const))
  const demandAggregateBySku = aggregateDemandBySku(demandProfiles)

  const surplusByNodeSku = new Map<string, number>()
  for (const position of inventoryPositions) {
    const avgDailyDemand = calculateAvgDailyDemandForNode(
      position.nodeId,
      position.sku,
      dcIds,
      demandProfileByNodeSku,
      demandAggregateBySku,
    )
    const surplus = calculateDonorSurplus({
      onHand: position.onHand,
      reserved: position.reserved,
      safetyStock: position.safetyStock,
      avgDailyDemand,
    })
    surplusByNodeSku.set(positionKey(position.nodeId, position.sku), surplus)
  }

  return { surplusByNodeSku, demandProfileByNodeSku, demandAggregateBySku }
}
