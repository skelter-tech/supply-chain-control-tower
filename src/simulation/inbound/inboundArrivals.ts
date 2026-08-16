import type { InboundOrder } from '../../domain/entities'

export type SimulatedArrival = {
  nodeId: string
  sku: string
  units: number
  arrivalHour: number
}

/**
 * Hora efetiva de chegada em relação ao início da simulação. Pedidos
 * `DELAYED` chegam `disruptionDelayHours` depois do `expectedAt` original.
 * `CANCELLED` nunca chega (retorna null). Chegada antes do início da
 * simulação é tratada como "já disponível na hora 0" — ASSUMPTION.
 */
export function computeEffectiveArrivalHour(
  order: InboundOrder,
  simulationStartAt: string,
  disruptionDelayHours: number,
): number | null {
  if (order.status === 'CANCELLED') {
    return null
  }
  const baseMs = new Date(order.expectedAt).getTime()
  const delayMs = order.status === 'DELAYED' ? disruptionDelayHours * 3_600_000 : 0
  const effectiveMs = baseMs + delayMs
  const startMs = new Date(simulationStartAt).getTime()
  const hourOffset = Math.round((effectiveMs - startMs) / 3_600_000)
  return Math.max(0, hourOffset)
}

/** Só inclui chegadas que caem dentro do horizonte simulado. */
export function buildInboundArrivals(
  inboundOrders: InboundOrder[],
  simulationStartAt: string,
  horizonHours: number,
  disruptionDelayHours: number,
): SimulatedArrival[] {
  const arrivals: SimulatedArrival[] = []
  for (const order of inboundOrders) {
    const arrivalHour = computeEffectiveArrivalHour(order, simulationStartAt, disruptionDelayHours)
    if (arrivalHour === null || arrivalHour >= horizonHours) {
      continue
    }
    if (order.confirmedUnits <= 0) {
      continue
    }
    arrivals.push({
      nodeId: order.destinationNodeId,
      sku: order.sku,
      units: order.confirmedUnits,
      arrivalHour,
    })
  }
  return arrivals
}
