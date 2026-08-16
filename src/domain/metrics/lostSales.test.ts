import { describe, expect, it } from 'vitest'
import { calculateLostGrossMargin, calculateLostRevenue, calculateLostSalesUnits } from './lostSales'

describe('calculateLostSalesUnits (FORMULA_LOST_SALES_V1)', () => {
  it('demanda menor que o disponível: zero perda', () => {
    expect(calculateLostSalesUnits(5, 10)).toBe(0)
  })

  it('demanda maior que o disponível: perde a diferença', () => {
    expect(calculateLostSalesUnits(10, 4)).toBe(6)
  })

  it('disponível negativo é tratado como zero', () => {
    expect(calculateLostSalesUnits(10, -3)).toBe(10)
  })
})

describe('calculateLostRevenue / calculateLostGrossMargin', () => {
  it('multiplica unidades perdidas pelo preço/margem unitária', () => {
    expect(calculateLostRevenue(3, 20)).toBe(60)
    expect(calculateLostGrossMargin(3, 8)).toBe(24)
  })

  it('protege contra unidades perdidas negativas', () => {
    expect(calculateLostRevenue(-3, 20)).toBe(0)
    expect(calculateLostGrossMargin(-3, 8)).toBe(0)
  })
})
