import type { OrchestratorRecommendation } from '../orchestrator/orchestratorAgent'
import type { AgentMessage } from '../agentMessage'

export type AuditFinding = {
  verified: boolean
  checksPerformed: string[]
  violations: string[]
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

const MARGIN_TOLERANCE = 0.01

/**
 * Agent 8 — Audit (docs/ARCHITECTURE.md, seção 14). Recalcula
 * independentemente a partir das listas cruas de ações aceitas/rejeitadas
 * — nunca confia cegamente nos totais que o Orchestrator reportou. Se
 * qualquer verificação falhar, `verified` fica `false` e a recomendação
 * não pode ser exibida como "VERIFIED" (seção 14, regra do Audit).
 */
export function runAuditAgent(
  recommendation: OrchestratorRecommendation,
  timestamp: string,
): AgentMessage<AuditFinding> {
  const violations: string[] = []
  const checksPerformed: string[] = []

  checksPerformed.push('Toda ação aceita é de fato feasible=true e sem rejectionReasons')
  for (const action of recommendation.acceptedActions) {
    if (!action.feasible || action.rejectionReasons.length > 0) {
      violations.push(`Ação aceita ${action.id} está inconsistente: feasible=${action.feasible}, motivos=${action.rejectionReasons.join('; ')}`)
    }
  }

  checksPerformed.push('Toda ação rejeitada tem feasible=false e pelo menos um motivo')
  for (const action of recommendation.rejectedActions) {
    if (action.feasible || action.rejectionReasons.length === 0) {
      violations.push(`Ação rejeitada ${action.id} está inconsistente: feasible=${action.feasible}, motivos=${action.rejectionReasons.length}`)
    }
  }

  checksPerformed.push('Nenhuma ação aceita com unidades <= 0')
  for (const action of recommendation.acceptedActions) {
    if (action.units <= 0) {
      violations.push(`Ação aceita ${action.id} tem unidades <= 0 (${action.units})`)
    }
  }

  checksPerformed.push('Sem rota duplicada (mesma origem, destino e SKU) entre as ações aceitas')
  const routeKeys = new Set<string>()
  for (const action of recommendation.acceptedActions) {
    const key = `${action.sourceNodeId}::${action.destinationNodeId}::${action.sku}`
    if (routeKeys.has(key)) {
      violations.push(`Rota duplicada entre ações aceitas: ${key}`)
    }
    routeKeys.add(key)
  }

  checksPerformed.push('expectedMarginPreserved recalculado bate com o total reportado pelo Orchestrator')
  const recomputedMargin = round2(recommendation.acceptedActions.reduce((sum, a) => sum + a.expectedMarginPreserved, 0))
  if (Math.abs(recomputedMargin - recommendation.expectedMarginPreserved) > MARGIN_TOLERANCE) {
    violations.push(
      `expectedMarginPreserved reportado (${recommendation.expectedMarginPreserved}) diverge do recalculado (${recomputedMargin})`,
    )
  }

  checksPerformed.push('expectedAvoidedLostSalesUnits recalculado bate com o total reportado pelo Orchestrator')
  const recomputedAvoided = recommendation.acceptedActions.reduce((sum, a) => sum + a.expectedAvoidedLostSales, 0)
  if (recomputedAvoided !== recommendation.expectedAvoidedLostSalesUnits) {
    violations.push(
      `expectedAvoidedLostSalesUnits reportado (${recommendation.expectedAvoidedLostSalesUnits}) diverge do recalculado (${recomputedAvoided})`,
    )
  }

  const verified = violations.length === 0

  return {
    id: 'MSG-AUDIT-001',
    agentId: 'audit',
    timestamp,
    type: 'AUDIT',
    severity: verified ? 'INFO' : 'CRITICAL',
    payload: { verified, checksPerformed, violations },
    evidenceIds: [...recommendation.acceptedActions.map((a) => a.id), ...recommendation.rejectedActions.map((a) => a.id)],
  }
}
