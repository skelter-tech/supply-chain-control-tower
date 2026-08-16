import { describe, expect, it } from 'vitest'
import type { DemandProfile } from '../../domain/entities'
import { demandRealizationKey, generateDemandRealization } from './demandRealization'

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

function buildProfile(overrides: Partial<DemandProfile> = {}): DemandProfile {
  return {
    nodeId: 'STR-001',
    sku: 'SKU-0001',
    avgDailyDemand: 24,
    demandStdDev: 5,
    hourlyWeights,
    weekdayFactors,
    ...overrides,
  }
}

describe('generateDemandRealization', () => {
  it('é determinística: mesma seed produz o mesmo mapa de demanda', () => {
    const profiles = [buildProfile()]
    const a = generateDemandRealization(profiles, 'seed-x', '2025-03-03T08:42:00.000Z', 72)
    const b = generateDemandRealization(profiles, 'seed-x', '2025-03-03T08:42:00.000Z', 72)
    expect([...a.entries()]).toEqual([...b.entries()])
  })

  it('seeds diferentes produzem realizações diferentes', () => {
    const profiles = [buildProfile()]
    const a = generateDemandRealization(profiles, 'seed-x', '2025-03-03T08:42:00.000Z', 72)
    const b = generateDemandRealization(profiles, 'seed-y', '2025-03-03T08:42:00.000Z', 72)
    expect([...a.values()]).not.toEqual([...b.values()])
  })

  it('nunca gera unidades negativas e só registra horas com demanda > 0', () => {
    const profiles = [buildProfile()]
    const realization = generateDemandRealization(profiles, 'seed-nonneg', '2025-03-03T08:42:00.000Z', 72)
    for (const units of realization.values()) {
      expect(units).toBeGreaterThan(0)
    }
  })

  it('a soma da demanda realizada se aproxima de avgDailyDemand * dias no horizonte', () => {
    // avgDailyDemand=24, distribuído igualmente por hora → média 1/h, 3 dias = 72 unidades esperadas.
    const profiles = [buildProfile({ avgDailyDemand: 24 })]
    const realization = generateDemandRealization(profiles, 'seed-magnitude', '2025-03-03T08:42:00.000Z', 72)
    const total = [...realization.values()].reduce((sum, v) => sum + v, 0)
    // Poisson(72): desvio padrão ~8.5. Faixa generosa (~±5 desvios) evita flakiness.
    expect(total).toBeGreaterThan(30)
    expect(total).toBeLessThan(115)
  })

  it('usa a chave nodeId::sku::hour', () => {
    const profiles = [buildProfile({ avgDailyDemand: 240 })] // lambda alto → quase certeza de demanda em toda hora
    const realization = generateDemandRealization(profiles, 'seed-key', '2025-03-03T08:42:00.000Z', 5)
    expect(realization.has(demandRealizationKey('STR-001', 'SKU-0001', 0))).toBe(true)
  })
})
