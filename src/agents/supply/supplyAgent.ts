import type { DemandProfile, DistributionCenter, InventoryPosition } from '../../domain/entities'
import { calculateNetworkDonorSurplus } from '../../optimization/constraints/networkDonorSurplus'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import type { AgentMessage } from '../agentMessage'

export type SkuSupplyStatus = {
  sku: string
  totalNetworkSurplus: number
  donorNodeCount: number
}

export type SupplyFinding = {
  skusAtRisk: number
  skusWithDonor: number
  skusWithoutDonor: string[]
  topDonorStatus: SkuSupplyStatus[]
  summary: string
}

const TOP_STATUS_LIMIT = 10

export type RunSupplyAgentParams = {
  exposureRecords: ExposureRecord[]
  inventoryPositions: InventoryPosition[]
  demandProfiles: DemandProfile[]
  distributionCenters: DistributionCenter[]
  timestamp: string
}

/**
 * Agent 3 — Supply (docs/ARCHITECTURE.md, seção 14). Identifica excedente
 * disponível na rede pros SKUs em risco, usando a MESMA função de excedente
 * que `allocateTransfers` (M4) — não é uma segunda opinião com números
 * diferentes, é a mesma fonte de verdade.
 */
export function runSupplyAgent(params: RunSupplyAgentParams): AgentMessage<SupplyFinding> {
  const { exposureRecords, inventoryPositions, demandProfiles, distributionCenters, timestamp } = params
  const dcIds = new Set(distributionCenters.map((dc) => dc.id))
  const { surplusByNodeSku } = calculateNetworkDonorSurplus(inventoryPositions, demandProfiles, dcIds)

  const atRiskSkus = [...new Set(exposureRecords.map((r) => r.sku))]

  const statusBySku: SkuSupplyStatus[] = atRiskSkus.map((sku) => {
    let totalNetworkSurplus = 0
    let donorNodeCount = 0
    for (const position of inventoryPositions) {
      if (position.sku !== sku) continue
      const surplus = surplusByNodeSku.get(`${position.nodeId}::${sku}`) ?? 0
      totalNetworkSurplus += surplus
      if (surplus > 0) donorNodeCount += 1
    }
    return { sku, totalNetworkSurplus: Math.round(totalNetworkSurplus * 100) / 100, donorNodeCount }
  })

  const withDonor = statusBySku.filter((s) => s.donorNodeCount > 0)
  const withoutDonor = statusBySku.filter((s) => s.donorNodeCount === 0)
  const topDonorStatus = [...withDonor].sort((a, b) => b.totalNetworkSurplus - a.totalNetworkSurplus).slice(0, TOP_STATUS_LIMIT)

  const summary =
    `${atRiskSkus.length} SKUs em risco analisados: ${withDonor.length} têm excedente disponível ` +
    `em algum nó da rede, ${withoutDonor.length} não têm nenhum doador possível.`

  return {
    id: 'MSG-SUPPLY-001',
    agentId: 'supply',
    timestamp,
    type: 'FINDING',
    severity: withoutDonor.length > 0 ? 'WARNING' : 'INFO',
    payload: {
      skusAtRisk: atRiskSkus.length,
      skusWithDonor: withDonor.length,
      skusWithoutDonor: withoutDonor.map((s) => s.sku),
      topDonorStatus,
      summary,
    },
    evidenceIds: topDonorStatus.map((s) => s.sku),
  }
}
