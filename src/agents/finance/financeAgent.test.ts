import { describe, expect, it } from 'vitest'
import type { TransferProposal } from '../../domain/entities'
import { runFinanceAgent } from './financeAgent'

function proposal(overrides: Partial<TransferProposal> = {}): TransferProposal {
  return {
    id: 'XFER-0001',
    sku: 'SKU-0001',
    sourceNodeId: 'STR-DONOR',
    destinationNodeId: 'STR-RECIPIENT',
    units: 10,
    distanceEquivalent: 50,
    transportCost: 90,
    handlingCost: 6,
    expectedAvoidedLostSales: 10,
    expectedMarginPreserved: 200,
    sourcePostTransferCoverageHours: 40,
    destinationPostTransferCoverageHours: 30,
    feasible: true,
    rejectionReasons: [],
    ...overrides,
  }
}

describe('runFinanceAgent', () => {
  it('soma a margem preservada só das propostas viáveis', () => {
    const proposals = [
      proposal({ id: 'XFER-1', feasible: true, expectedMarginPreserved: 200 }),
      proposal({ id: 'XFER-2', feasible: false, rejectionReasons: ['NEGATIVE_NET_BENEFIT: x'], expectedMarginPreserved: 999 }),
    ]
    const message = runFinanceAgent(proposals, '2025-03-03T08:46:00.000Z')
    expect(message.payload.totalExpectedMarginPreserved).toBe(200)
  })

  it('type REJECTION quando existe rejeição econômica, APPROVAL quando não existe', () => {
    const withRejection = runFinanceAgent(
      [proposal({ feasible: false, rejectionReasons: ['NEGATIVE_NET_BENEFIT: x'] })],
      '2025-03-03T08:46:00.000Z',
    )
    expect(withRejection.type).toBe('REJECTION')

    const withoutRejection = runFinanceAgent([proposal({ feasible: true })], '2025-03-03T08:46:00.000Z')
    expect(withoutRejection.type).toBe('APPROVAL')
  })

  it('não conta rejeição logística (ex.: ARRIVES_TOO_LATE) como rejeição econômica', () => {
    const message = runFinanceAgent(
      [proposal({ feasible: false, rejectionReasons: ['ARRIVES_TOO_LATE: x'] })],
      '2025-03-03T08:46:00.000Z',
    )
    expect(message.payload.rejectedForCostCount).toBe(0)
    expect(message.type).toBe('APPROVAL')
  })
})
