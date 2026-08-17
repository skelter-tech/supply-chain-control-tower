import { describe, expect, it } from 'vitest'
import type { TransferProposal } from '../../domain/entities'
import { runLogisticsAgent } from './logisticsAgent'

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

describe('runLogisticsAgent', () => {
  it('separa bloqueios logísticos de bloqueios econômicos', () => {
    const proposals = [
      proposal({ id: 'XFER-1', feasible: true, rejectionReasons: [] }),
      proposal({ id: 'XFER-2', feasible: false, rejectionReasons: ['ARRIVES_TOO_LATE: motivo'] }),
      proposal({ id: 'XFER-3', feasible: false, rejectionReasons: ['NEGATIVE_NET_BENEFIT: motivo'] }),
    ]
    const message = runLogisticsAgent(proposals, '2025-03-03T08:45:00.000Z')

    expect(message.payload.proposedCount).toBe(3)
    expect(message.payload.feasibleCount).toBe(1)
    expect(message.payload.blockedByLogisticsCount).toBe(1) // só o ARRIVES_TOO_LATE
  })

  it('referencia todos os IDs de proposta como evidência', () => {
    const proposals = [proposal({ id: 'XFER-1' }), proposal({ id: 'XFER-2' })]
    const message = runLogisticsAgent(proposals, '2025-03-03T08:45:00.000Z')
    expect(message.evidenceIds).toEqual(['XFER-1', 'XFER-2'])
  })
})
