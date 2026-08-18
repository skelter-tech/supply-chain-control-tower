import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { runScenarioComparison } from '../scenarios/runScenarioComparison'

const HORIZON_HOURS = 72

function runDoNothing(seed: string) {
  const world = buildWorld(seed)
  return { world, ...runScenarioComparison(world, HORIZON_HOURS) }
}

describe('cenário "Do Nothing" (M2 — mundo real do MVP, com reposição de rotina)', () => {
  it('gera um resultado de simulação completo, sem estoque negativo', () => {
    const { doNothing: result } = runDoNothing(DEMO_SUPPLIER_DELAY_001)

    for (const [key, position] of result.finalInventory) {
      expect(position.onHand, `onHand negativo em ${key}`).toBeGreaterThanOrEqual(0)
    }
    expect(result.hourly).toHaveLength(HORIZON_HOURS)
    expect(result.kpis.fillRate).toBeGreaterThanOrEqual(0)
    expect(result.kpis.fillRate).toBeLessThanOrEqual(1)
  })

  it('é reprodutível: mesma seed produz exatamente o mesmo resultado', () => {
    const resultA = runDoNothing(DEMO_SUPPLIER_DELAY_001).doNothing
    const resultB = runDoNothing(DEMO_SUPPLIER_DELAY_001).doNothing
    expect(resultA.kpis).toEqual(resultB.kpis)
  })

  it('a disrupção do fornecedor Alfa Supply produz um efeito operacional mensurável', () => {
    const { doNothing: result } = runDoNothing(DEMO_SUPPLIER_DELAY_001)

    // "Não fazer nada" diante da disrupção deve custar alguma coisa —
    // senão a disrupção sintética não está criando um cenário interessante.
    expect(result.kpis.lostSalesUnits).toBeGreaterThan(0)
    expect(result.kpis.storesAtRisk).toBeGreaterThan(0)
    expect(result.kpis.earliestStockoutHour).not.toBeNull()
    expect(result.kpis.earliestStockoutHour as number).toBeLessThanOrEqual(HORIZON_HOURS)
  })

  it('nem todo SKU do catálogo está em risco — a reposição de rotina protege quem não depende do fornecedor disrompido', () => {
    const { exposure, world } = runDoNothing(DEMO_SUPPLIER_DELAY_001)
    // Com reposição CD->loja modelada, a exposição fica concentrada num
    // subconjunto do catálogo — não é mais 100% dos SKUs (senão a
    // disrupção não seria a causa real, e sim falta de reposição geral).
    expect(exposure.summary.impactedSkuCount).toBeLessThan(world.products.length)
    expect(exposure.summary.impactedSkuCount).toBeGreaterThan(0)
  })
})
