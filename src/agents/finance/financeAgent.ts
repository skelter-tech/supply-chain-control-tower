import type { TransferProposal } from '../../domain/entities'
import type { AgentMessage } from '../agentMessage'

export type FinanceFinding = {
  totalExpectedMarginPreserved: number
  totalLogisticsCost: number
  rejectedForCostCount: number
  rejectedProposals: TransferProposal[]
  summary: string
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Agent 5 — Finance (docs/ARCHITECTURE.md, seção 14). Capaz de rejeitar
 * propostas de Logistics — mas não inventa a rejeição: só destaca as
 * propostas que `allocateTransfers` (M4) já marcou com
 * `NEGATIVE_NET_BENEFIT`, e soma a margem preservada real das aceitas.
 */
export function runFinanceAgent(proposals: TransferProposal[], timestamp: string): AgentMessage<FinanceFinding> {
  const feasible = proposals.filter((p) => p.feasible)
  const rejectedForCost = proposals.filter((p) => p.rejectionReasons.some((r) => r.startsWith('NEGATIVE_NET_BENEFIT')))

  const totalExpectedMarginPreserved = round2(feasible.reduce((sum, p) => sum + p.expectedMarginPreserved, 0))
  const totalLogisticsCost = round2(feasible.reduce((sum, p) => sum + p.transportCost + p.handlingCost, 0))

  const summary =
    rejectedForCost.length > 0
      ? `Rejeitadas ${rejectedForCost.length} movimentações por custo logístico superar a margem preservada. ` +
        `Margem total preservada nas aceitas: R$ ${totalExpectedMarginPreserved.toFixed(2)}.`
      : `Nenhuma movimentação rejeitada por motivo econômico. Margem total preservada: R$ ${totalExpectedMarginPreserved.toFixed(2)}.`

  return {
    id: 'MSG-FINANCE-001',
    agentId: 'finance',
    timestamp,
    type: rejectedForCost.length > 0 ? 'REJECTION' : 'APPROVAL',
    severity: rejectedForCost.length > 0 ? 'WARNING' : 'INFO',
    payload: {
      totalExpectedMarginPreserved,
      totalLogisticsCost,
      rejectedForCostCount: rejectedForCost.length,
      rejectedProposals: rejectedForCost,
      summary,
    },
    evidenceIds: [...feasible.map((p) => p.id), ...rejectedForCost.map((p) => p.id)],
  }
}
