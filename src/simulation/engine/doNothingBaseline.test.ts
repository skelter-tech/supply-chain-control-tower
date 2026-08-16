import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { generateDemandRealization } from '../demand/demandRealization'
import { simulateHorizon } from './simulateHorizon'

const HORIZON_HOURS = 72

function runDoNothing(seed: string) {
  const world = buildWorld(seed)
  const demandRealization = generateDemandRealization(
    world.demandProfiles,
    seed,
    world.disruption.occurredAt,
    HORIZON_HOURS,
  )
  return simulateHorizon({
    seed,
    startAt: world.disruption.occurredAt,
    horizonHours: HORIZON_HOURS,
    inventoryPositions: world.inventoryPositions,
    inboundOrders: world.inboundOrders,
    demandRealization,
    disruptionDelayHours: world.disruption.delayHours,
    products: world.products,
  })
}

describe('cenário "Do Nothing" (M2 — mundo real do MVP)', () => {
  it('gera um resultado de simulação completo, sem estoque negativo', () => {
    const result = runDoNothing(DEMO_SUPPLIER_DELAY_001)

    for (const [key, position] of result.finalInventory) {
      expect(position.onHand, `onHand negativo em ${key}`).toBeGreaterThanOrEqual(0)
    }
    expect(result.hourly).toHaveLength(HORIZON_HOURS)
    expect(result.kpis.fillRate).toBeGreaterThanOrEqual(0)
    expect(result.kpis.fillRate).toBeLessThanOrEqual(1)
  })

  it('é reprodutível: mesma seed produz exatamente o mesmo resultado', () => {
    const resultA = runDoNothing(DEMO_SUPPLIER_DELAY_001)
    const resultB = runDoNothing(DEMO_SUPPLIER_DELAY_001)
    expect(resultA.kpis).toEqual(resultB.kpis)
  })

  it('a disrupção do fornecedor Alfa Supply produz um efeito operacional mensurável', () => {
    const result = runDoNothing(DEMO_SUPPLIER_DELAY_001)

    // "Não fazer nada" diante da disrupção deve custar alguma coisa —
    // senão a disrupção sintética não está criando um cenário interessante.
    expect(result.kpis.lostSalesUnits).toBeGreaterThan(0)
    expect(result.kpis.storesAtRisk).toBeGreaterThan(0)
    expect(result.kpis.earliestStockoutHour).not.toBeNull()
    expect(result.kpis.earliestStockoutHour as number).toBeLessThanOrEqual(HORIZON_HOURS)
  })
})
