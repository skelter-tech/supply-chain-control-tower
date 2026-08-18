import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { calculateMarginPreserved, calculateNetEconomicBenefit } from '../../domain/metrics/scenarioComparison'
import { runScenarioComparison } from './runScenarioComparison'

const HORIZON_HOURS = 72

function runComparison(seed: string) {
  const world = buildWorld(seed)
  return runScenarioComparison(world, HORIZON_HOURS)
}

describe('Recommended Plan vs Do Nothing (M7) sobre o mundo real do MVP', () => {
  it('os dois branches partem da mesma demanda realizada (integridade de comparação, seção 21)', () => {
    const { doNothing, recommendedPlan } = runComparison(DEMO_SUPPLIER_DELAY_001)
    const totalDemandDoNothing = doNothing.hourly.reduce((sum, h) => sum + h.demandUnits, 0)
    const totalDemandRecommended = recommendedPlan.hourly.reduce((sum, h) => sum + h.demandUnits, 0)
    expect(totalDemandRecommended).toBe(totalDemandDoNothing)
  })

  it('o Recommended Plan nunca fica pior que Do Nothing em vendas perdidas', () => {
    const { doNothing, recommendedPlan } = runComparison(DEMO_SUPPLIER_DELAY_001)
    expect(recommendedPlan.kpis.lostSalesUnits).toBeLessThanOrEqual(doNothing.kpis.lostSalesUnits)
  })

  it('o Recommended Plan de fato faz diferença mensurável (não é um plano vazio)', () => {
    const { doNothing, recommendedPlan, acceptedProposals } = runComparison(DEMO_SUPPLIER_DELAY_001)
    expect(acceptedProposals.length).toBeGreaterThan(0)
    expect(recommendedPlan.kpis.lostSalesUnits).toBeLessThan(doNothing.kpis.lostSalesUnits)
  })

  it('nenhum nó doador termina com estoque negativo depois da dedução da transferência', () => {
    const { recommendedPlan } = runComparison(DEMO_SUPPLIER_DELAY_001)
    for (const [key, position] of recommendedPlan.finalInventory) {
      expect(position.onHand, `onHand negativo em ${key}`).toBeGreaterThanOrEqual(0)
    }
  })

  it('margem preservada e benefício econômico líquido são calculáveis e coerentes', () => {
    const { doNothing, recommendedPlan, acceptedProposals } = runComparison(DEMO_SUPPLIER_DELAY_001)
    const marginPreserved = calculateMarginPreserved(doNothing.kpis.lostGrossMargin, recommendedPlan.kpis.lostGrossMargin)
    const incrementalCost = acceptedProposals.reduce((sum, p) => sum + p.transportCost + p.handlingCost, 0)
    const netBenefit = calculateNetEconomicBenefit(marginPreserved, incrementalCost)

    expect(marginPreserved).toBeGreaterThanOrEqual(0)
    expect(Number.isFinite(netBenefit)).toBe(true)
  })

  it('é reprodutível: mesma seed produz exatamente o mesmo resultado nos dois branches', () => {
    const runA = runComparison(DEMO_SUPPLIER_DELAY_001)
    const runB = runComparison(DEMO_SUPPLIER_DELAY_001)
    expect(runA.doNothing.kpis).toEqual(runB.doNothing.kpis)
    expect(runA.recommendedPlan.kpis).toEqual(runB.recommendedPlan.kpis)
  })
})
