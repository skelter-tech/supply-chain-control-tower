import { describe, expect, it } from 'vitest'
import type { TransferProposal } from '../../domain/entities'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import { runRedTeamAgent } from './redTeamAgent'

function proposal(overrides: Partial<TransferProposal> = {}): TransferProposal {
  return {
    id: 'XFER-0001',
    sku: 'SKU-0001',
    sourceNodeId: 'STR-DONOR',
    destinationNodeId: 'STR-RECIPIENT',
    units: 10,
    distanceEquivalent: 50,
    transportCost: 90,
    handlingCost: 6,
    expectedAvoidedLostSales: 10,
    expectedMarginPreserved: 200,
    sourcePostTransferCoverageHours: 40,
    destinationPostTransferCoverageHours: 30,
    feasible: true,
    rejectionReasons: [],
    ...overrides,
  }
}

function record(overrides: Partial<ExposureRecord> = {}): ExposureRecord {
  return {
    nodeId: 'STR-RECIPIENT',
    sku: 'SKU-0001',
    abcClass: 'A',
    firstStockoutHour: 10,
    lostSalesUnits: 10,
    lostRevenue: 200,
    marginAtRisk: 100,
    hasActivePromotion: false,
    operationalRiskScore: 80,
    ...overrides,
  }
}

describe('runRedTeamAgent', () => {
  it('não levanta objeção quando o plano está genuinamente limpo', () => {
    const message = runRedTeamAgent({
      proposals: [proposal({ sourcePostTransferCoverageHours: 100, expectedAvoidedLostSales: 10 })],
      exposureRecords: [record({ lostSalesUnits: 10 })],
      timestamp: '2025-03-03T08:47:00.000Z',
    })
    expect(message.payload.objections).toEqual([])
    expect(message.type).toBe('FINDING')
    expect(message.severity).toBe('INFO')
  })

  it('TIGHT_DONOR_COVERAGE: doador fica com cobertura perto do piso protegido', () => {
    const message = runRedTeamAgent({
      proposals: [proposal({ sourcePostTransferCoverageHours: 25 })], // piso é 24h, buffer é +6h = 30h
      exposureRecords: [record()],
      timestamp: '2025-03-03T08:47:00.000Z',
    })
    expect(message.payload.objections.map((o) => o.code)).toContain('TIGHT_DONOR_COVERAGE')
    expect(message.type).toBe('OBJECTION')
  })

  it('DONOR_CONCENTRATION: mesmo doador serve 3+ transferências aceitas', () => {
    const message = runRedTeamAgent({
      proposals: [
        proposal({ id: 'XFER-1', sourceNodeId: 'STR-DONOR', destinationNodeId: 'STR-A' }),
        proposal({ id: 'XFER-2', sourceNodeId: 'STR-DONOR', destinationNodeId: 'STR-B' }),
        proposal({ id: 'XFER-3', sourceNodeId: 'STR-DONOR', destinationNodeId: 'STR-C' }),
      ],
      exposureRecords: [],
      timestamp: '2025-03-03T08:47:00.000Z',
    })
    expect(message.payload.objections.map((o) => o.code)).toContain('DONOR_CONCENTRATION')
  })

  it('PARTIAL_COVERAGE: unidades transferidas não cobrem toda a perda projetada', () => {
    const message = runRedTeamAgent({
      proposals: [proposal({ expectedAvoidedLostSales: 5 })],
      exposureRecords: [record({ lostSalesUnits: 20 })],
      timestamp: '2025-03-03T08:47:00.000Z',
    })
    expect(message.payload.objections.map((o) => o.code)).toContain('PARTIAL_COVERAGE')
  })

  it('propostas rejeitadas (feasible=false) não entram na análise de objeção', () => {
    const message = runRedTeamAgent({
      proposals: [proposal({ feasible: false, sourcePostTransferCoverageHours: 1, rejectionReasons: ['X'] })],
      exposureRecords: [record()],
      timestamp: '2025-03-03T08:47:00.000Z',
    })
    expect(message.payload.objections).toEqual([])
  })
})
