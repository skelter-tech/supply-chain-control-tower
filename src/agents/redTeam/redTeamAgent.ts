import type { TransferProposal } from '../../domain/entities'
import { MINIMUM_DONOR_COVERAGE_HOURS } from '../../optimization/constraints/donorSurplus'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import type { AgentMessage } from '../agentMessage'

export type RedTeamObjectionCode = 'TIGHT_DONOR_COVERAGE' | 'DONOR_CONCENTRATION' | 'PARTIAL_COVERAGE'

export type RedTeamObjection = {
  code: RedTeamObjectionCode
  message: string
  evidenceIds: string[]
}

export type RedTeamFinding = {
  objections: RedTeamObjection[]
  summary: string
}

const TIGHT_COVERAGE_BUFFER_HOURS = 6
const TIGHT_COVERAGE_THRESHOLD_HOURS = MINIMUM_DONOR_COVERAGE_HOURS + TIGHT_COVERAGE_BUFFER_HOURS
const DONOR_CONCENTRATION_THRESHOLD = 3

export type RunRedTeamAgentParams = {
  proposals: TransferProposal[]
  exposureRecords: ExposureRecord[]
  timestamp: string
}

/**
 * Agent 6 — Red Team (docs/ARCHITECTURE.md, seção 14). Só levanta objeção
 * quando os dados já calculados (M2-M4) sustentam uma de verdade — nunca
 * fabrica desacordo por teatro (seção 14, regra explícita do Red Team).
 */
export function runRedTeamAgent(params: RunRedTeamAgentParams): AgentMessage<RedTeamFinding> {
  const { proposals, exposureRecords, timestamp } = params
  const accepted = proposals.filter((p) => p.feasible)
  const objections: RedTeamObjection[] = []

  const tight = accepted.filter((p) => p.sourcePostTransferCoverageHours < TIGHT_COVERAGE_THRESHOLD_HOURS)
  if (tight.length > 0) {
    objections.push({
      code: 'TIGHT_DONOR_COVERAGE',
      message:
        `${tight.length} transferência(s) aceita(s) deixam o nó doador com cobertura pós-transferência ` +
        `abaixo de ${TIGHT_COVERAGE_THRESHOLD_HOURS}h — perto do piso protegido de ${MINIMUM_DONOR_COVERAGE_HOURS}h.`,
      evidenceIds: tight.map((p) => p.id),
    })
  }

  const bySource = new Map<string, TransferProposal[]>()
  for (const p of accepted) {
    const list = bySource.get(p.sourceNodeId)
    if (list) list.push(p)
    else bySource.set(p.sourceNodeId, [p])
  }
  const concentrated = [...bySource.entries()].filter(([, list]) => list.length >= DONOR_CONCENTRATION_THRESHOLD)
  if (concentrated.length > 0) {
    const nodeIds = concentrated.map(([nodeId]) => nodeId).join(', ')
    objections.push({
      code: 'DONOR_CONCENTRATION',
      message: `Nó(s) ${nodeIds} concentram ${DONOR_CONCENTRATION_THRESHOLD}+ transferências aceitas cada — dependência de um único doador.`,
      evidenceIds: concentrated.flatMap(([, list]) => list.map((p) => p.id)),
    })
  }

  const exposureByNodeSku = new Map(exposureRecords.map((r) => [`${r.nodeId}::${r.sku}`, r] as const))
  const partial = accepted.filter((p) => {
    const record = exposureByNodeSku.get(`${p.destinationNodeId}::${p.sku}`)
    return record !== undefined && p.expectedAvoidedLostSales < record.lostSalesUnits
  })
  if (partial.length > 0) {
    objections.push({
      code: 'PARTIAL_COVERAGE',
      message: `${partial.length} transferência(s) não cobrem toda a perda projetada — parte da ruptura permanece mesmo com o plano executado.`,
      evidenceIds: partial.map((p) => p.id),
    })
  }

  const summary =
    objections.length > 0
      ? `${objections.length} objeção(ões) levantada(s) contra o plano proposto.`
      : 'Nenhuma objeção legítima encontrada contra o plano proposto.'

  return {
    id: 'MSG-REDTEAM-001',
    agentId: 'redTeam',
    timestamp,
    type: objections.length > 0 ? 'OBJECTION' : 'FINDING',
    severity: objections.length > 0 ? 'WARNING' : 'INFO',
    payload: { objections, summary },
    evidenceIds: objections.flatMap((o) => o.evidenceIds),
  }
}
