import { describe, expect, it } from 'vitest'
import type { InboundOrder } from '../../domain/entities'
import { buildInboundArrivals, computeEffectiveArrivalHour } from './inboundArrivals'

const SIM_START = '2025-03-03T08:42:00.000Z'

function buildOrder(overrides: Partial<InboundOrder> = {}): InboundOrder {
  return {
    id: 'INB-00001',
    supplierId: 'SUP-01',
    destinationNodeId: 'DC-01',
    sku: 'SKU-0001',
    expectedUnits: 100,
    confirmedUnits: 100,
    expectedAt: '2025-03-04T08:42:00.000Z', // 24h depois do início
    status: 'CONFIRMED',
    ...overrides,
  }
}

describe('computeEffectiveArrivalHour', () => {
  it('pedido não atrasado chega na hora esperada', () => {
    const order = buildOrder({ status: 'CONFIRMED' })
    expect(computeEffectiveArrivalHour(order, SIM_START, 72)).toBe(24)
  })

  it('pedido DELAYED chega delayHours depois do esperado original', () => {
    const order = buildOrder({ status: 'DELAYED' })
    expect(computeEffectiveArrivalHour(order, SIM_START, 72)).toBe(24 + 72)
  })

  it('CANCELLED nunca chega', () => {
    const order = buildOrder({ status: 'CANCELLED' })
    expect(computeEffectiveArrivalHour(order, SIM_START, 72)).toBeNull()
  })

  it('pedido esperado antes do início da simulação chega na hora 0', () => {
    const order = buildOrder({ status: 'CONFIRMED', expectedAt: '2025-03-01T00:00:00.000Z' })
    expect(computeEffectiveArrivalHour(order, SIM_START, 72)).toBe(0)
  })
})

describe('buildInboundArrivals', () => {
  it('ignora chegadas fora do horizonte simulado', () => {
    const orders = [
      buildOrder({ id: 'A', expectedAt: '2025-03-04T08:42:00.000Z' }), // hora 24, dentro
      buildOrder({ id: 'B', expectedAt: '2025-03-10T08:42:00.000Z' }), // muito depois, fora de 72h
    ]
    const arrivals = buildInboundArrivals(orders, SIM_START, 72, 72)
    expect(arrivals).toHaveLength(1)
    expect(arrivals[0]?.arrivalHour).toBe(24)
  })

  it('usa confirmedUnits, não expectedUnits', () => {
    const orders = [buildOrder({ expectedUnits: 100, confirmedUnits: 40 })]
    const arrivals = buildInboundArrivals(orders, SIM_START, 72, 72)
    expect(arrivals[0]?.units).toBe(40)
  })

  it('ignora pedidos com confirmedUnits zero', () => {
    const orders = [buildOrder({ confirmedUnits: 0 })]
    expect(buildInboundArrivals(orders, SIM_START, 72, 72)).toHaveLength(0)
  })
})
