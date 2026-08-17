export type AgentMessageType = 'FINDING' | 'PROPOSAL' | 'OBJECTION' | 'REJECTION' | 'APPROVAL' | 'AUDIT'
export type AgentSeverity = 'INFO' | 'WARNING' | 'CRITICAL'

/**
 * Contrato de comunicação entre agentes (docs/ARCHITECTURE.md, seção 15).
 * Todo agente é um módulo determinístico que consome saída estruturada dos
 * motores (M1-M4) e devolve isto — nunca prosa livre, nunca número
 * inventado. `evidenceIds` referencia IDs reais já existentes no domínio
 * (disrupção, pedido de inbound, proposta de transferência, SKU+loja).
 */
export type AgentMessage<T> = {
  id: string
  agentId: string
  timestamp: string
  type: AgentMessageType
  severity?: AgentSeverity
  payload: T
  evidenceIds: string[]
}
