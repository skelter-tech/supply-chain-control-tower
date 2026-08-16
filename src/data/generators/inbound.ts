import type { DistributionCenter, InboundOrder, Product, Supplier } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'

const MIN_ORDERS_PER_PRODUCT_PER_DC = 1
const MAX_ORDERS_PER_PRODUCT_PER_DC = 2
const HORIZON_START_DAYS = 0
const HORIZON_END_DAYS = 10

/** Só gera pedidos futuros em relação a referenceDate — pedidos já entregues não importam para a simulação. */
export function generateInboundOrders(
  rng: Rng,
  distributionCenters: DistributionCenter[],
  products: Product[],
  suppliersById: Map<string, Supplier>,
  referenceDate: string,
): InboundOrder[] {
  const orders: InboundOrder[] = []
  const referenceTime = new Date(`${referenceDate}T00:00:00.000Z`).getTime()
  let sequence = 0

  for (const product of products) {
    const supplier = suppliersById.get(product.supplierId)
    if (!supplier) {
      continue
    }
    for (const dc of distributionCenters) {
      const orderCount = rng.int(MIN_ORDERS_PER_PRODUCT_PER_DC, MAX_ORDERS_PER_PRODUCT_PER_DC)
      for (let i = 0; i < orderCount; i++) {
        sequence += 1
        const offsetDays = rng.float(HORIZON_START_DAYS, HORIZON_END_DAYS)
        const expectedAt = new Date(referenceTime + offsetDays * 86_400_000).toISOString()
        const units = product.casePack * rng.int(2, 20)
        const status = offsetDays <= 3 ? 'CONFIRMED' : 'PLANNED'

        orders.push({
          id: `INB-${String(sequence).padStart(5, '0')}`,
          supplierId: supplier.id,
          destinationNodeId: dc.id,
          sku: product.sku,
          expectedUnits: units,
          confirmedUnits: units,
          expectedAt,
          status,
        })
      }
    }
  }

  return orders
}
