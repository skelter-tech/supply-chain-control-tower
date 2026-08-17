import type { TransferProposal } from '../domain/entities'
import type { World } from '../data/repositories/worldRepository'
import type { ExposureReport } from '../simulation/exposure/exposureRecord'
import type { AgentMessage } from './agentMessage'
import { runSentinelAgent, type SentinelFinding } from './sentinel/sentinelAgent'
import { runDemandAgent, type DemandFinding } from './demand/demandAgent'
import { runSupplyAgent, type SupplyFinding } from './supply/supplyAgent'
import { runLogisticsAgent, type LogisticsFinding } from './logistics/logisticsAgent'
import { runFinanceAgent, type FinanceFinding } from './finance/financeAgent'
import { runRedTeamAgent, type RedTeamFinding } from './redTeam/redTeamAgent'
import { runOrchestratorAgent, type OrchestratorRecommendation } from './orchestrator/orchestratorAgent'
import { runAuditAgent, type AuditFinding } from './audit/auditAgent'

/** Offsets em segundos desde a disrupção — só pra dar ordem cronológica real às mensagens, não é a velocidade de replay da UI (seção 24, isso é M6). */
const AGENT_OFFSET_SECONDS = {
  sentinel: 0,
  demand: 30,
  supply: 60,
  logistics: 90,
  finance: 120,
  redTeam: 150,
  orchestrator: 180,
  audit: 210,
} as const

function offsetTimestamp(baseIso: string, seconds: number): string {
  return new Date(new Date(baseIso).getTime() + seconds * 1000).toISOString()
}

export type RunAgentChainParams = {
  world: Pick<
    World,
    'disruption' | 'inboundOrders' | 'stores' | 'distributionCenters' | 'inventoryPositions' | 'demandProfiles'
  >
  exposure: ExposureReport
  proposals: TransferProposal[]
}

export type AgentChainResult = {
  sentinel: AgentMessage<SentinelFinding>
  demand: AgentMessage<DemandFinding>
  supply: AgentMessage<SupplyFinding>
  logistics: AgentMessage<LogisticsFinding>
  finance: AgentMessage<FinanceFinding>
  redTeam: AgentMessage<RedTeamFinding>
  orchestrator: AgentMessage<OrchestratorRecommendation>
  audit: AgentMessage<AuditFinding>
  /** Ordem cronológica, pronta pra alimentar a Decision Room (M6). */
  messages: AgentMessage<unknown>[]
}

/**
 * Encadeia os 8 agentes (docs/ARCHITECTURE.md, seções 14-15) na ordem
 * causal Sentinel → Demand → Supply → Logistics → Finance → Red Team →
 * Orchestrator → Audit. Cada um só lê o que os motores (M1-M4) e os
 * agentes anteriores já produziram — nenhum agente recalcula ou inventa
 * número.
 */
export function runAgentChain(params: RunAgentChainParams): AgentChainResult {
  const { world, exposure, proposals } = params
  const baseTime = world.disruption.occurredAt

  const sentinel = runSentinelAgent(world.disruption, world.inboundOrders)
  const demand = runDemandAgent(exposure, offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.demand))
  const supply = runSupplyAgent({
    exposureRecords: exposure.records,
    inventoryPositions: world.inventoryPositions,
    demandProfiles: world.demandProfiles,
    distributionCenters: world.distributionCenters,
    timestamp: offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.supply),
  })
  const logistics = runLogisticsAgent(proposals, offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.logistics))
  const finance = runFinanceAgent(proposals, offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.finance))
  const redTeam = runRedTeamAgent({
    proposals,
    exposureRecords: exposure.records,
    timestamp: offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.redTeam),
  })
  const orchestrator = runOrchestratorAgent({
    proposals,
    redTeamObjections: redTeam.payload.objections,
    timestamp: offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.orchestrator),
  })
  const audit = runAuditAgent(orchestrator.payload, offsetTimestamp(baseTime, AGENT_OFFSET_SECONDS.audit))

  return {
    sentinel,
    demand,
    supply,
    logistics,
    finance,
    redTeam,
    orchestrator,
    audit,
    messages: [sentinel, demand, supply, logistics, finance, redTeam, orchestrator, audit],
  }
}
