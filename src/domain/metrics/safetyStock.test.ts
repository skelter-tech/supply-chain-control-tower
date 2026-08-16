import { describe, expect, it } from 'vitest'
import { calculateSafetyStock, DEFAULT_SERVICE_LEVEL_Z } from './safetyStock'

describe('calculateSafetyStock (FORMULA_SAFETY_STOCK_V1)', () => {
  it('aplica z * stddev * sqrt(leadTimeDays)', () => {
    const result = calculateSafetyStock({ demandStdDev: 10, leadTimeDays: 4 })
    expect(result).toBeCloseTo(DEFAULT_SERVICE_LEVEL_Z * 10 * 2)
  })

  it('aceita um z customizado', () => {
    const result = calculateSafetyStock({ demandStdDev: 10, leadTimeDays: 4, z: 2 })
    expect(result).toBeCloseTo(2 * 10 * 2)
  })

  it('retorna 0 para desvio padrão zero ou negativo', () => {
    expect(calculateSafetyStock({ demandStdDev: 0, leadTimeDays: 5 })).toBe(0)
    expect(calculateSafetyStock({ demandStdDev: -3, leadTimeDays: 5 })).toBe(0)
  })

  it('retorna 0 para lead time zero ou negativo (protege contra sqrt de número negativo)', () => {
    expect(calculateSafetyStock({ demandStdDev: 10, leadTimeDays: 0 })).toBe(0)
    expect(calculateSafetyStock({ demandStdDev: 10, leadTimeDays: -1 })).toBe(0)
  })
})
