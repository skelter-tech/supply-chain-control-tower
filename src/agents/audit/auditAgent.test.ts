import { describe, expect, it } from 'vitest'
import type { TransferProposal } from '../../domain/entities'
import type { OrchestratorRecommendation } from '../orchestrator/orchestratorAgent'
import { runAuditAgent } from './auditAgent'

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

function recommendation(overrides: Partial<OrchestratorRecommendation> = {}): OrchestratorRecommendation {
  const accepted = [proposal()]
  return {
    acceptedActions: accepted,
    rejectedActions: [],
    expectedMarginPreserved: 200,
    expectedAvoidedLostSalesUnits: 10,
    assumptions: [],
    unresolvedRisks: [],
    rationale: '',
    ...overrides,
  }
}

describe('runAuditAgent', () => {
  it('verified=true quando tudo está consistente', () => {
    const message = runAuditAgent(recommendation(), '2025-03-03T08:49:00.000Z')
    expect(message.payload.verified).toBe(true)
    expect(message.payload.violations).toEqual([])
    expect(message.severity).toBe('INFO')
  })

  it('pega margem reportada divergente da recalculada (dado corrompido de propósito)', () => {
    const message = runAuditAgent(recommendation({ expectedMarginPreserved: 999_999 }), '2025-03-03T08:49:00.000Z')
    expect(message.payload.verified).toBe(false)
    expect(message.payload.violations.some((v) => v.includes('expectedMarginPreserved'))).toBe(true)
    expect(message.severity).toBe('CRITICAL')
  })

  it('pega ação "aceita" que na verdade tem rejectionReasons preenchido', () => {
    const badAction = proposal({ feasible: true, rejectionReasons: ['NEGATIVE_NET_BENEFIT: x'] })
    const message = runAuditAgent(recommendation({ acceptedActions: [badAction] }), '2025-03-03T08:49:00.000Z')
    expect(message.payload.verified).toBe(false)
    expect(message.payload.violations.some((v) => v.includes(badAction.id))).toBe(true)
  })

  it('pega rota duplicada entre ações aceitas', () => {
    const a = proposal({ id: 'XFER-1' })
    const b = proposal({ id: 'XFER-2' }) // mesma origem, destino e sku que 'a'
    const message = runAuditAgent(recommendation({ acceptedActions: [a, b] }), '2025-03-03T08:49:00.000Z')
    expect(message.payload.verified).toBe(false)
    expect(message.payload.violations.some((v) => v.includes('Rota duplicada'))).toBe(true)
  })

  it('pega unidades <= 0 numa ação aceita', () => {
    const badAction = proposal({ units: 0 })
    const message = runAuditAgent(recommendation({ acceptedActions: [badAction] }), '2025-03-03T08:49:00.000Z')
    expect(message.payload.verified).toBe(false)
  })
})
