import { describe, expect, it } from 'vitest'
import type { DisruptionEvent, InboundOrder } from '../../domain/entities'
import { runSentinelAgent } from './sentinelAgent'

const disruption: DisruptionEvent = {
  id: 'EVT-SUPPLIER-DELAY-001',
  eventType: 'SUPPLIER_DELAY',
  occurredAt: '2025-03-03T08:42:00.000Z',
  supplierId: 'SUP-01',
  delayHours: 72,
  impactedInboundIds: ['INB-00001', 'INB-00002'],
  severity: 'HIGH',
}

const inboundOrders: InboundOrder[] = [
  {
    id: 'INB-00001',
    supplierId: 'SUP-01',
    destinationNodeId: 'DC-01',
    sku: 'SKU-0001',
    expectedUnits: 100,
    confirmedUnits: 100,
    expectedAt: '2025-03-04T08:42:00.000Z',
    status: 'DELAYED',
  },
  {
    id: 'INB-00002',
    supplierId: 'SUP-01',
    destinationNodeId: 'DC-02',
    sku: 'SKU-0002',
    expectedUnits: 50,
    confirmedUnits: 50,
    expectedAt: '2025-03-04T10:00:00.000Z',
    status: 'DELAYED',
  },
  {
    id: 'INB-00003',
    supplierId: 'SUP-01',
    destinationNodeId: 'DC-01',
    sku: 'SKU-0003',
    expectedUnits: 20,
    confirmedUnits: 20,
    expectedAt: '2025-03-05T00:00:00.000Z',
    status: 'CONFIRMED', // não impactado
  },
]

describe('runSentinelAgent', () => {
  it('mapeia só os pedidos que a disrupção de fato impactou', () => {
    const message = runSentinelAgent(disruption, inboundOrders)
    expect(message.payload.impactedSkus.sort()).toEqual(['SKU-0001', 'SKU-0002'])
    expect(message.payload.impactedNodes.sort()).toEqual(['DC-01', 'DC-02'])
  })

  it('referencia a disrupção e os pedidos impactados como evidência', () => {
    const message = runSentinelAgent(disruption, inboundOrders)
    expect(message.evidenceIds).toEqual(['EVT-SUPPLIER-DELAY-001', 'INB-00001', 'INB-00002'])
  })

  it('não inclui o pedido não impactado (INB-00003) em lugar nenhum', () => {
    const message = runSentinelAgent(disruption, inboundOrders)
    expect(message.evidenceIds).not.toContain('INB-00003')
    expect(message.payload.impactedSkus).not.toContain('SKU-0003')
  })

  it('mapeia severidade HIGH/CRITICAL pra mensagem CRITICAL', () => {
    const high = runSentinelAgent(disruption, inboundOrders)
    expect(high.severity).toBe('CRITICAL')
    const low = runSentinelAgent({ ...disruption, severity: 'LOW' }, inboundOrders)
    expect(low.severity).toBe('INFO')
  })

  it('usa o timestamp real da disrupção, não um valor arbitrário', () => {
    const message = runSentinelAgent(disruption, inboundOrders)
    expect(message.timestamp).toBe(disruption.occurredAt)
  })
})
