import { describe, expect, it } from 'vitest'
import type { ExposureRecord, ExposureReport } from '../../simulation/exposure/exposureRecord'
import { runDemandAgent } from './demandAgent'

function record(overrides: Partial<ExposureRecord> = {}): ExposureRecord {
  return {
    nodeId: 'STR-001',
    sku: 'SKU-0001',
    abcClass: 'A',
    firstStockoutHour: 10,
    lostSalesUnits: 5,
    lostRevenue: 100,
    marginAtRisk: 60,
    hasActivePromotion: false,
    operationalRiskScore: 70,
    ...overrides,
  }
}

describe('runDemandAgent', () => {
  it('espelha o resumo do ExposureReport sem recalcular nada', () => {
    const report: ExposureReport = {
      records: [record()],
      summary: {
        impactedSkuCount: 1,
        impactedStoreCount: 1,
        campaignSensitiveSkuCount: 0,
        totalMarginAtRisk: 60,
        earliestStockoutHour: 10,
      },
    }
    const message = runDemandAgent(report, '2025-03-03T08:43:00.000Z')
    expect(message.payload.impactedSkuCount).toBe(1)
    expect(message.payload.totalMarginAtRisk).toBe(60)
    expect(message.payload.topRecords).toHaveLength(1)
  })

  it('limita a lista de destaque aos 10 registros de maior risco', () => {
    const records = Array.from({ length: 25 }, (_, i) => record({ nodeId: `STR-${i}`, operationalRiskScore: i }))
    const report: ExposureReport = {
      records,
      summary: {
        impactedSkuCount: 1,
        impactedStoreCount: 25,
        campaignSensitiveSkuCount: 0,
        totalMarginAtRisk: 100,
        earliestStockoutHour: 1,
      },
    }
    const message = runDemandAgent(report, '2025-03-03T08:43:00.000Z')
    expect(message.payload.topRecords).toHaveLength(10)
  })

  it('severidade INFO quando não há loja impactada', () => {
    const report: ExposureReport = {
      records: [],
      summary: {
        impactedSkuCount: 0,
        impactedStoreCount: 0,
        campaignSensitiveSkuCount: 0,
        totalMarginAtRisk: 0,
        earliestStockoutHour: null,
      },
    }
    const message = runDemandAgent(report, '2025-03-03T08:43:00.000Z')
    expect(message.severity).toBe('INFO')
  })
})
