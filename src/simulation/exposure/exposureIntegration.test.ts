import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { generateDemandRealization } from '../demand/demandRealization'
import { simulateHorizon } from '../engine/simulateHorizon'
import { buildExposureReport } from './buildExposureReport'

const HORIZON_HOURS = 72

describe('exposição (M3) sobre o mundo real do MVP', () => {
  it('explica a disrupção antes de qualquer mitigação: registros, resumo e score coerentes', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    const demandRealization = generateDemandRealization(
      world.demandProfiles,
      DEMO_SUPPLIER_DELAY_001,
      world.disruption.occurredAt,
      HORIZON_HOURS,
    )
    const simulation = simulateHorizon({
      seed: DEMO_SUPPLIER_DELAY_001,
      startAt: world.disruption.occurredAt,
      horizonHours: HORIZON_HOURS,
      inventoryPositions: world.inventoryPositions,
      inboundOrders: world.inboundOrders,
      demandRealization,
      disruptionDelayHours: world.disruption.delayHours,
      products: world.products,
    })

    const exposure = buildExposureReport({
      simulation,
      abcClassification: world.abcClassification,
      promotions: world.promotions,
      inventoryPositions: world.inventoryPositions,
      horizonHours: HORIZON_HOURS,
    })

    expect(exposure.records.length).toBeGreaterThan(0)
    expect(exposure.summary.impactedSkuCount).toBeGreaterThan(0)
    expect(exposure.summary.impactedStoreCount).toBeGreaterThan(0)
    expect(exposure.summary.earliestStockoutHour).not.toBeNull()

    // Soma da margem em risco dos registros bate com a margem perdida total da simulação
    // (todo outcome com lostSalesUnits > 0 vira exatamente um registro de exposição).
    expect(exposure.summary.totalMarginAtRisk).toBeCloseTo(simulation.kpis.lostGrossMargin, 1)

    // Cada score é válido e a ordenação é decrescente.
    for (let i = 1; i < exposure.records.length; i++) {
      expect(exposure.records[i - 1]!.operationalRiskScore).toBeGreaterThanOrEqual(
        exposure.records[i]!.operationalRiskScore,
      )
    }
    for (const record of exposure.records) {
      expect(record.operationalRiskScore).toBeGreaterThanOrEqual(0)
      expect(record.operationalRiskScore).toBeLessThanOrEqual(100)
    }
  })

  it('é reprodutível: mesma seed produz o mesmo relatório de exposição', () => {
    const buildReport = () => {
      const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
      const demandRealization = generateDemandRealization(
        world.demandProfiles,
        DEMO_SUPPLIER_DELAY_001,
        world.disruption.occurredAt,
        HORIZON_HOURS,
      )
      const simulation = simulateHorizon({
        seed: DEMO_SUPPLIER_DELAY_001,
        startAt: world.disruption.occurredAt,
        horizonHours: HORIZON_HOURS,
        inventoryPositions: world.inventoryPositions,
        inboundOrders: world.inboundOrders,
        demandRealization,
        disruptionDelayHours: world.disruption.delayHours,
        products: world.products,
      })
      return buildExposureReport({
        simulation,
        abcClassification: world.abcClassification,
        promotions: world.promotions,
        inventoryPositions: world.inventoryPositions,
        horizonHours: HORIZON_HOURS,
      })
    }

    expect(buildReport()).toEqual(buildReport())
  })
})
