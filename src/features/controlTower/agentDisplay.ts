import type { AgentMessage, AgentSeverity } from '../../agents/agentMessage'

export const AGENT_LABELS: Record<string, string> = {
  sentinel: 'Sentinel',
  demand: 'Demand Intelligence',
  supply: 'Supply',
  logistics: 'Logistics',
  finance: 'Finance',
  redTeam: 'Red Team',
  orchestrator: 'Orchestrator',
  audit: 'Audit',
}

export function agentLabel(agentId: string): string {
  return AGENT_LABELS[agentId] ?? agentId
}

export const SEVERITY_LABELS: Record<AgentSeverity, string> = {
  INFO: 'Info',
  WARNING: 'Atenção',
  CRITICAL: 'Crítico',
}

/**
 * Cada payload de agente tem um texto-resumo em campo diferente
 * (`summary` na maioria, `rationale` no Orchestrator, nenhum no Audit —
 * que expõe `verified`/`violations`). Esta função unifica pra exibição
 * genérica em cards, sem duplicar a lógica de formatação em cada tela.
 */
export function messageSummaryText(message: AgentMessage<unknown>): string {
  const payload = message.payload as Record<string, unknown>

  if (typeof payload.summary === 'string') {
    return payload.summary
  }
  if (typeof payload.rationale === 'string') {
    return payload.rationale
  }
  if (typeof payload.verified === 'boolean') {
    const violations = Array.isArray(payload.violations) ? payload.violations.length : 0
    return payload.verified
      ? 'Recomendação verificada: todos os números batem com os motores.'
      : `Auditoria reprovou: ${violations} violação(ões) encontrada(s).`
  }
  return ''
}
