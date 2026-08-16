import { describe, expect, it } from 'vitest'
import type { InventoryPosition, Promotion } from '../../domain/entities'
import type { AbcClassificationResult } from '../../domain/metrics/abcClassification'
import type { NodeSkuOutcome } from '../engine/simulateHorizon'
import { buildExposureReport } from './buildExposureReport'

function outcome(overrides: Partial<NodeSkuOutcome> = {}): NodeSkuOutcome {
  return {
    nodeId: 'STR-001',
    sku: 'SKU-0001',
    totalDemandUnits: 20,
    fulfilledUnits: 10,
    lostSalesUnits: 10,
    lostRevenue: 200,
    lostGrossMargin: 80,
    firstStockoutHour: 12,
    ...overrides,
  }
}

const abcClassification: AbcClassificationResult[] = [
  { sku: 'SKU-0001', class: 'A', annualizedSalesValue: 100_000, cumulativeShare: 0.5 },
  { sku: 'SKU-0002', class: 'C', annualizedSalesValue: 1_000, cumulativeShare: 0.99 },
]

describe('buildExposureReport', () => {
  it('só inclui SKU-loja com ruptura real (lostSalesUnits > 0)', () => {
    const report = buildExposureReport({
      simulation: { nodeSkuOutcomes: [outcome(), outcome({ nodeId: 'STR-002', lostSalesUnits: 0, firstStockoutHour: null })] },
      abcClassification,
      promotions: [],
      inventoryPositions: [],
      horizonHours: 72,
    })

    expect(report.records).toHaveLength(1)
    expect(report.records[0]?.nodeId).toBe('STR-001')
  })

  it('marca hasActivePromotion quando existe promoção pra essa loja+sku', () => {
    const promotions: Promotion[] = [
      { id: 'PROMO-001', sku: 'SKU-0001', storeIds: ['STR-001'], startsAt: '', endsAt: '', expectedDemandMultiplier: 1.5 },
    ]
    const report = buildExposureReport({
      simulation: { nodeSkuOutcomes: [outcome()] },
      abcClassification,
      promotions,
      inventoryPositions: [],
      horizonHours: 72,
    })
    expect(report.records[0]?.hasActivePromotion).toBe(true)
    expect(report.summary.campaignSensitiveSkuCount).toBe(1)
  })

  it('usa a classe ABC do mapa fornecido, default C se ausente', () => {
    const report = buildExposureReport({
      simulation: { nodeSkuOutcomes: [outcome({ sku: 'SKU-9999' })] },
      abcClassification,
      promotions: [],
      inventoryPositions: [],
      horizonHours: 72,
    })
    expect(report.records[0]?.abcClass).toBe('C')
  })

  it('calcula o excedente de rede excluindo a própria loja', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'STR-001', sku: 'SKU-0001', onHand: 100, reserved: 0, safetyStock: 20, inboundConfirmed: 0 },
      { nodeId: 'DC-01', sku: 'SKU-0001', onHand: 500, reserved: 0, safetyStock: 50, inboundConfirmed: 0 },
    ]
    // Excedente próprio (STR-001): 100-0-20=80. Excedente DC-01: 500-0-50=450.
    // networkSurplusForSku (excluindo a própria loja) deve ser 450, não 530.
    const withoutSubstitute = buildExposureReport({
      simulation: { nodeSkuOutcomes: [outcome()] },
      abcClassification,
      promotions: [],
      inventoryPositions: [],
      horizonHours: 72,
    })
    const withSubstitute = buildExposureReport({
      simulation: { nodeSkuOutcomes: [outcome()] },
      abcClassification,
      promotions: [],
      inventoryPositions,
      horizonHours: 72,
    })
    // Mais substituto disponível na rede → score de risco menor.
    expect(withSubstitute.records[0]!.operationalRiskScore).toBeLessThan(
      withoutSubstitute.records[0]!.operationalRiskScore,
    )
  })

  it('resumo agrega SKUs/lojas impactados e margem em risco total', () => {
    const report = buildExposureReport({
      simulation: {
        nodeSkuOutcomes: [
          outcome({ nodeId: 'STR-001', sku: 'SKU-0001', lostGrossMargin: 80, firstStockoutHour: 10 }),
          outcome({ nodeId: 'STR-002', sku: 'SKU-0001', lostGrossMargin: 40, firstStockoutHour: 20 }),
          outcome({ nodeId: 'STR-001', sku: 'SKU-0002', lostGrossMargin: 15, firstStockoutHour: 5 }),
        ],
      },
      abcClassification,
      promotions: [],
      inventoryPositions: [],
      horizonHours: 72,
    })

    expect(report.summary.impactedSkuCount).toBe(2)
    expect(report.summary.impactedStoreCount).toBe(2)
    expect(report.summary.totalMarginAtRisk).toBeCloseTo(135)
    expect(report.summary.earliestStockoutHour).toBe(5)
  })

  it('ordena os registros do maior para o menor risco', () => {
    const report = buildExposureReport({
      simulation: {
        nodeSkuOutcomes: [
          outcome({ nodeId: 'STR-001', sku: 'SKU-0001', firstStockoutHour: 60, lostGrossMargin: 5 }),
          outcome({ nodeId: 'STR-002', sku: 'SKU-0002', firstStockoutHour: 1, lostGrossMargin: 5000 }),
        ],
      },
      abcClassification,
      promotions: [],
      inventoryPositions: [],
      horizonHours: 72,
    })
    expect(report.records[0]?.nodeId).toBe('STR-002')
  })
})
