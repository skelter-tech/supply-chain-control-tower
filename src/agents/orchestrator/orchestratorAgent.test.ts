import { describe, expect, it } from 'vitest'
import type { TransferProposal } from '../../domain/entities'
import type { RedTeamObjection } from '../redTeam/redTeamAgent'
import { runOrchestratorAgent } from './orchestratorAgent'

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

describe('runOrchestratorAgent', () => {
  it('separa aceitas de rejeitadas e soma só as aceitas', () => {
    const message = runOrchestratorAgent({
      proposals: [
        proposal({ id: 'XFER-1', feasible: true, expectedMarginPreserved: 200, expectedAvoidedLostSales: 10 }),
        proposal({ id: 'XFER-2', feasible: false, expectedMarginPreserved: 999, rejectionReasons: ['X'] }),
      ],
      redTeamObjections: [],
      timestamp: '2025-03-03T08:48:00.000Z',
    })

    expect(message.payload.acceptedActions).toHaveLength(1)
    expect(message.payload.rejectedActions).toHaveLength(1)
    expect(message.payload.expectedMarginPreserved).toBe(200)
  })

  it('propaga as objeções do Red Team como riscos não resolvidos', () => {
    const objections: RedTeamObjection[] = [
      { code: 'TIGHT_DONOR_COVERAGE', message: 'cobertura apertada', evidenceIds: ['XFER-1'] },
    ]
    const message = runOrchestratorAgent({
      proposals: [proposal()],
      redTeamObjections: objections,
      timestamp: '2025-03-03T08:48:00.000Z',
    })
    expect(message.payload.unresolvedRisks).toEqual(['cobertura apertada'])
    expect(message.severity).toBe('WARNING')
  })

  it('lista premissas com os valores reais das constantes, não texto solto', () => {
    const message = runOrchestratorAgent({ proposals: [], redTeamObjections: [], timestamp: '2025-03-03T08:48:00.000Z' })
    expect(message.payload.assumptions.some((a) => a.includes('24h'))).toBe(true)
  })
})
