import type { DisruptionEvent, DisruptionSeverity, InboundOrder } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'

const NEAR_TERM_WINDOW_HOURS = 168
/** Fração dos pedidos próximos do fornecedor primário efetivamente atrasados — "parte do volume programado". */
const IMPACT_PROBABILITY = 0.78

export type DisruptionGenerationResult = {
  event: DisruptionEvent
  inboundOrders: InboundOrder[]
}

function classifySeverity(affectedSkuCount: number): DisruptionSeverity {
  if (affectedSkuCount < 40) return 'LOW'
  if (affectedSkuCount < 90) return 'MEDIUM'
  if (affectedSkuCount <= 160) return 'HIGH'
  return 'CRITICAL'
}

export function generateSupplierDelayDisruption(
  rng: Rng,
  inboundOrders: InboundOrder[],
  primarySupplierId: string,
  occurredAt: string,
  delayHours: number,
): DisruptionGenerationResult {
  const occurredAtMs = new Date(occurredAt).getTime()
  const windowEndMs = occurredAtMs + NEAR_TERM_WINDOW_HOURS * 3_600_000

  const candidateIds = inboundOrders
    .filter((order) => {
      if (order.supplierId !== primarySupplierId) return false
      if (order.status !== 'PLANNED' && order.status !== 'CONFIRMED') return false
      const expectedAtMs = new Date(order.expectedAt).getTime()
      return expectedAtMs >= occurredAtMs && expectedAtMs <= windowEndMs
    })
    .filter(() => rng.bool(IMPACT_PROBABILITY))
    .map((order) => order.id)

  const impactedIds = new Set(candidateIds)
  const updatedOrders = inboundOrders.map((order) =>
    impactedIds.has(order.id) ? { ...order, status: 'DELAYED' as const } : order,
  )

  const affectedSkuCount = new Set(
    updatedOrders.filter((o) => impactedIds.has(o.id)).map((o) => o.sku),
  ).size

  const event: DisruptionEvent = {
    id: 'EVT-SUPPLIER-DELAY-001',
    eventType: 'SUPPLIER_DELAY',
    occurredAt,
    supplierId: primarySupplierId,
    delayHours,
    impactedInboundIds: [...impactedIds],
    severity: classifySeverity(affectedSkuCount),
  }

  return { event, inboundOrders: updatedOrders }
}
