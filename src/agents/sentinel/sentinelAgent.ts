import type { DisruptionEvent, DisruptionSeverity, InboundOrder } from '../../domain/entities'
import type { AgentMessage, AgentSeverity } from '../agentMessage'

export type SentinelFinding = {
  impactedSkus: string[]
  impactedNodes: string[]
  riskScore: number
  summary: string
  evidenceIds: string[]
}

const SEVERITY_RISK_SCORE: Record<DisruptionSeverity, number> = { LOW: 25, MEDIUM: 50, HIGH: 75, CRITICAL: 95 }
const SEVERITY_MESSAGE_LEVEL: Record<DisruptionSeverity, AgentSeverity> = {
  LOW: 'INFO',
  MEDIUM: 'WARNING',
  HIGH: 'CRITICAL',
  CRITICAL: 'CRITICAL',
}

/**
 * Primeiro agente da cadeia (docs/ARCHITECTURE.md, seção 14, Agent 1).
 * Detecta a disrupção, classifica severidade, mapeia inbound impactado.
 * Não calcula nada novo — só lê o `DisruptionEvent` já produzido pelo
 * gerador (M1) e os `InboundOrder` que ele mesmo marcou como impactados.
 */
export function runSentinelAgent(
  disruption: DisruptionEvent,
  inboundOrders: InboundOrder[],
): AgentMessage<SentinelFinding> {
  const impactedOrders = inboundOrders.filter((order) => disruption.impactedInboundIds.includes(order.id))
  const impactedSkus = [...new Set(impactedOrders.map((order) => order.sku))]
  const impactedNodes = [...new Set(impactedOrders.map((order) => order.destinationNodeId))]
  const riskScore = SEVERITY_RISK_SCORE[disruption.severity]

  const summary =
    `Fornecedor ${disruption.supplierId} reportou atraso de ${disruption.delayHours}h. ` +
    `${impactedOrders.length} pedidos de inbound impactados, cobrindo ${impactedSkus.length} SKUs ` +
    `em ${impactedNodes.length} nós. Severidade: ${disruption.severity}.`

  const evidenceIds = [disruption.id, ...impactedOrders.map((order) => order.id)]

  return {
    id: 'MSG-SENTINEL-001',
    agentId: 'sentinel',
    timestamp: disruption.occurredAt,
    type: 'FINDING',
    severity: SEVERITY_MESSAGE_LEVEL[disruption.severity],
    payload: { impactedSkus, impactedNodes, riskScore, summary, evidenceIds },
    evidenceIds,
  }
}
