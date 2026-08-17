import type { TransferProposal } from '../../domain/entities'
import type { AgentMessage } from '../agentMessage'

export type LogisticsFinding = {
  proposedCount: number
  feasibleCount: number
  blockedByLogisticsCount: number
  proposals: TransferProposal[]
  summary: string
}

/**
 * Agent 4 — Logistics (docs/ARCHITECTURE.md, seção 14). Não gera nada
 * novo: relata o conjunto completo de propostas que `allocateTransfers`
 * (M4) já calculou, separando o que foi bloqueado por razão logística
 * (distância, capacidade, case pack, prioridade) do que passa adiante pra
 * o Finance avaliar economicamente.
 */
export function runLogisticsAgent(proposals: TransferProposal[], timestamp: string): AgentMessage<LogisticsFinding> {
  const feasible = proposals.filter((p) => p.feasible)
  const blockedByLogistics = proposals.filter(
    (p) => !p.feasible && !p.rejectionReasons.some((r) => r.startsWith('NEGATIVE_NET_BENEFIT')),
  )

  const summary =
    `${proposals.length} movimentações candidatas geradas. ${feasible.length} viáveis logisticamente. ` +
    `${blockedByLogistics.length} bloqueadas por restrição operacional (distância, capacidade, case pack ou prioridade).`

  return {
    id: 'MSG-LOGISTICS-001',
    agentId: 'logistics',
    timestamp,
    type: 'PROPOSAL',
    severity: 'INFO',
    payload: {
      proposedCount: proposals.length,
      feasibleCount: feasible.length,
      blockedByLogisticsCount: blockedByLogistics.length,
      proposals,
      summary,
    },
    evidenceIds: proposals.map((p) => p.id),
  }
}
