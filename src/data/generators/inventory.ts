import type {
  DemandProfile,
  DistributionCenter,
  InventoryPosition,
  Product,
  Store,
  Supplier,
} from '../../domain/entities'
import { aggregateDemandBySku } from '../../domain/metrics/demandAggregation'
import { calculateSafetyStock } from '../../domain/metrics/safetyStock'
import type { Rng } from '../../simulation/random/seededRandom'

export function generateInventoryPositions(
  rng: Rng,
  stores: Store[],
  distributionCenters: DistributionCenter[],
  products: Product[],
  demandProfiles: DemandProfile[],
  suppliersById: Map<string, Supplier>,
): InventoryPosition[] {
  const positions: InventoryPosition[] = []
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

    return {
      nodeId,
      sku: product.sku,
      onHand,
      reserved,
      safetyStock: Math.round(safetyStock),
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
      positions.push(buildPosition(store.id, product, safetyStock, [3, 14]))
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
