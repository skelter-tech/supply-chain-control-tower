import type { TransferProposal } from '../../domain/entities'
import { MINIMUM_DONOR_COVERAGE_HOURS } from '../../optimization/constraints/donorSurplus'
import { DISTANCE_COST_PER_UNIT, FIXED_DISPATCH_COST, UNIT_HANDLING_COST } from '../../domain/metrics/transferCost'
import { DEFAULT_SERVICE_LEVEL_Z } from '../../domain/metrics/safetyStock'
import type { RedTeamObjection } from '../redTeam/redTeamAgent'
import type { AgentMessage } from '../agentMessage'

export type OrchestratorRecommendation = {
  acceptedActions: TransferProposal[]
  rejectedActions: TransferProposal[]
  expectedMarginPreserved: number
  expectedAvoidedLostSalesUnits: number
  assumptions: string[]
  unresolvedRisks: string[]
  rationale: string
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export type RunOrchestratorAgentParams = {
  proposals: TransferProposal[]
  redTeamObjections: RedTeamObjection[]
  timestamp: string
}

/**
 * Agent 7 — Orchestrator (docs/ARCHITECTURE.md, seção 14). Combina o que
 * já foi calculado (M4) e levantado pelo Red Team num plano final — não
 * decide nada novo por conta própria, e não tem "revisão" automática de
 * plano rejeitado no MVP (fica no backlog: seção 13, passo 9 da espec).
 */
export function runOrchestratorAgent(params: RunOrchestratorAgentParams): AgentMessage<OrchestratorRecommendation> {
  const { proposals, redTeamObjections, timestamp } = params
  const acceptedActions = proposals.filter((p) => p.feasible)
  const rejectedActions = proposals.filter((p) => !p.feasible)

  const expectedMarginPreserved = round2(acceptedActions.reduce((sum, p) => sum + p.expectedMarginPreserved, 0))
  const expectedAvoidedLostSalesUnits = acceptedActions.reduce((sum, p) => sum + p.expectedAvoidedLostSales, 0)

  const assumptions = [
    `Cobertura mínima protegida do doador: ${MINIMUM_DONOR_COVERAGE_HOURS}h.`,
    `Nível de serviço-alvo do safety stock: z=${DEFAULT_SERVICE_LEVEL_Z}.`,
    `Custo de despacho fixo: R$ ${FIXED_DISPATCH_COST}, R$ ${DISTANCE_COST_PER_UNIT}/unidade de distância, R$ ${UNIT_HANDLING_COST}/unidade transportada.`,
    'Risco residual do doador (estimated_source_risk_cost) tratado como zero — a proteção de cobertura já impede exposição do doador.',
  ]

  const unresolvedRisks = redTeamObjections.map((o) => o.message)

  const rationale =
    `${acceptedActions.length} de ${proposals.length} movimentações candidatas aceitas. ` +
    `Margem total preservada estimada: R$ ${expectedMarginPreserved.toFixed(2)}, ` +
    `${expectedAvoidedLostSalesUnits} unidades de venda perdida evitadas. ` +
    `${rejectedActions.length} rejeitadas por restrição operacional ou econômica.`

  return {
    id: 'MSG-ORCHESTRATOR-001',
    agentId: 'orchestrator',
    timestamp,
    type: 'APPROVAL',
    severity: unresolvedRisks.length > 0 ? 'WARNING' : 'INFO',
    payload: {
      acceptedActions,
      rejectedActions,
      expectedMarginPreserved,
      expectedAvoidedLostSalesUnits,
      assumptions,
      unresolvedRisks,
      rationale,
    },
    evidenceIds: [...acceptedActions.map((p) => p.id), ...rejectedActions.map((p) => p.id)],
  }
}
