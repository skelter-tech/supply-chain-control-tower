import type { ExposureRecord, ExposureReport } from '../../simulation/exposure/exposureRecord'
import type { AgentMessage } from '../agentMessage'

export type DemandFinding = {
  impactedSkuCount: number
  impactedStoreCount: number
  campaignSensitiveSkuCount: number
  totalMarginAtRisk: number
  earliestStockoutHour: number | null
  /** Os N registros de maior Operational Risk Score, já vem ordenado do M3. */
  topRecords: ExposureRecord[]
  summary: string
}

const TOP_RECORDS_LIMIT = 10

/**
 * Agent 2 — Demand Intelligence (docs/ARCHITECTURE.md, seção 14). Não
 * recalcula nada: é uma leitura estruturada do `ExposureReport` que o M3
 * já produziu a partir da simulação "Do Nothing" (M2).
 */
export function runDemandAgent(exposure: ExposureReport, timestamp: string): AgentMessage<DemandFinding> {
  const topRecords = exposure.records.slice(0, TOP_RECORDS_LIMIT)

  const summary =
    `${exposure.summary.impactedSkuCount} SKUs em ${exposure.summary.impactedStoreCount} lojas com ruptura ` +
    `projetada. Margem em risco: R$ ${exposure.summary.totalMarginAtRisk.toFixed(2)}. ` +
    `${exposure.summary.campaignSensitiveSkuCount} SKUs em promoção ativa expostos.`

  return {
    id: 'MSG-DEMAND-001',
    agentId: 'demand',
    timestamp,
    type: 'FINDING',
    severity: exposure.summary.impactedStoreCount > 0 ? 'WARNING' : 'INFO',
    payload: {
      impactedSkuCount: exposure.summary.impactedSkuCount,
      impactedStoreCount: exposure.summary.impactedStoreCount,
      campaignSensitiveSkuCount: exposure.summary.campaignSensitiveSkuCount,
      totalMarginAtRisk: exposure.summary.totalMarginAtRisk,
      earliestStockoutHour: exposure.summary.earliestStockoutHour,
      topRecords,
      summary,
    },
    evidenceIds: topRecords.map((r) => `${r.nodeId}::${r.sku}`),
  }
}
