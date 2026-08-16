import type {
  DemandProfile,
  DistributionCenter,
  InboundOrder,
  InventoryPosition,
  Product,
  Store,
  Supplier,
} from '../../domain/entities'
import { calculateSafetyStock } from '../../domain/metrics/safetyStock'
import type { Rng } from '../../simulation/random/seededRandom'

type DemandAggregate = { totalAvgDailyDemand: number; combinedStdDev: number }

function aggregateDemandBySku(demandProfiles: DemandProfile[]): Map<string, DemandAggregate> {
  const bySku = new Map<string, DemandAggregate>()
  for (const profile of demandProfiles) {
    const current = bySku.get(profile.sku) ?? { totalAvgDailyDemand: 0, combinedStdDev: 0 }
    bySku.set(profile.sku, {
      totalAvgDailyDemand: current.totalAvgDailyDemand + profile.avgDailyDemand,
      // Somando variâncias assumindo lojas aproximadamente independentes.
      combinedStdDev: Math.sqrt(current.combinedStdDev ** 2 + profile.demandStdDev ** 2),
    })
  }
  return bySku
}

function inboundSummaryByNodeSku(
  inboundOrders: InboundOrder[],
): Map<string, { confirmedUnits: number; earliestExpectedAt: string }> {
  const map = new Map<string, { confirmedUnits: number; earliestExpectedAt: string }>()
  for (const order of inboundOrders) {
    if (order.status !== 'PLANNED' && order.status !== 'CONFIRMED') {
      continue
    }
    const key = `${order.destinationNodeId}::${order.sku}`
    const existing = map.get(key)
    if (!existing) {
      map.set(key, { confirmedUnits: order.confirmedUnits, earliestExpectedAt: order.expectedAt })
    } else {
      map.set(key, {
        confirmedUnits: existing.confirmedUnits + order.confirmedUnits,
        earliestExpectedAt: order.expectedAt < existing.earliestExpectedAt ? order.expectedAt : existing.earliestExpectedAt,
      })
    }
  }
  return map
}

export function generateInventoryPositions(
  rng: Rng,
  stores: Store[],
  distributionCenters: DistributionCenter[],
  products: Product[],
  demandProfiles: DemandProfile[],
  suppliersById: Map<string, Supplier>,
  inboundOrders: InboundOrder[],
): InventoryPosition[] {
  const positions: InventoryPosition[] = []
  const inboundByNodeSku = inboundSummaryByNodeSku(inboundOrders)
  const demandAggregateBySku = aggregateDemandBySku(demandProfiles)
  const demandProfileByStoreSku = new Map(
    demandProfiles.map((p) => [`${p.nodeId}::${p.sku}`, p] as const),
  )

  const buildPosition = (
    nodeId: string,
    product: Product,
    safetyStock: number,
    onHandBaselineMultiplierRange: readonly [number, number],
  ): InventoryPosition => {
    const onHandMultiplier = rng.float(...onHandBaselineMultiplierRange)
    const onHand = Math.max(0, Math.round(safetyStock * onHandMultiplier))
    const reserved = Math.round(onHand * rng.float(0, 0.1))
    const inbound = inboundByNodeSku.get(`${nodeId}::${product.sku}`)

    return {
      nodeId,
      sku: product.sku,
      onHand,
      reserved,
      safetyStock: Math.round(safetyStock),
      inboundConfirmed: inbound?.confirmedUnits ?? 0,
      ...(inbound ? { inboundExpectedAt: inbound.earliestExpectedAt } : {}),
    }
  }

  for (const product of products) {
    const supplier = suppliersById.get(product.supplierId)
    const leadTimeDays = (supplier?.defaultLeadTimeHours ?? 48) / 24

    for (const store of stores) {
      const profile = demandProfileByStoreSku.get(`${store.id}::${product.sku}`)
      const safetyStock = calculateSafetyStock({
        demandStdDev: profile?.demandStdDev ?? 0,
        leadTimeDays,
      })
      // Faixa ampla para criar tanto lojas "doadoras" quanto lojas em risco real de ruptura.
      positions.push(buildPosition(store.id, product, safetyStock, [0.4, 2.8]))
    }

    const aggregate = demandAggregateBySku.get(product.sku)
    const dcSafetyStock = calculateSafetyStock({
      demandStdDev: aggregate?.combinedStdDev ?? 0,
      leadTimeDays,
    })
    for (const dc of distributionCenters) {
      // DCs carregam buffer maior — são a reserva estratégica da rede.
      positions.push(buildPosition(dc.id, product, dcSafetyStock, [1.5, 4.5]))
    }
  }

  return positions
}
