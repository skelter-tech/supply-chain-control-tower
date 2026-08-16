import { describe, expect, it } from 'vitest'
import { calculateFillRate } from './fillRate'

describe('calculateFillRate (FORMULA_FILL_RATE_V1)', () => {
  it('divide unidades atendidas pela demanda total', () => {
    expect(calculateFillRate(80, 100)).toBeCloseTo(0.8)
  })

  it('retorna 1 quando não houve demanda (protege divisão por zero)', () => {
    expect(calculateFillRate(0, 0)).toBe(1)
  })

  it('atendimento total dá fill rate 1', () => {
    expect(calculateFillRate(50, 50)).toBe(1)
  })
})
