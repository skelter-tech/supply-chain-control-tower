import { describe, expect, it } from 'vitest'
import { calculateCoverageHours, calculateDonorMinimumUnits, calculateDonorSurplus } from './donorSurplus'

describe('calculateDonorMinimumUnits (FORMULA_DONOR_SURPLUS_V1)', () => {
  it('usa safety stock quando ele é maior que a cobertura mínima', () => {
    // 24h * (avgDailyDemand/24) = avgDailyDemand = 10. safetyStock=50 > 10.
    expect(calculateDonorMinimumUnits(50, 10)).toBe(50)
  })

  it('usa a cobertura mínima quando ela é maior que o safety stock', () => {
    // avgDailyDemand=240 → 24h de cobertura = 240 unidades > safetyStock(5)
    expect(calculateDonorMinimumUnits(5, 240)).toBe(240)
  })
})

describe('calculateDonorSurplus', () => {
  it('excedente é o disponível acima do mínimo protegido', () => {
    const surplus = calculateDonorSurplus({ onHand: 200, reserved: 0, safetyStock: 50, avgDailyDemand: 10 })
    expect(surplus).toBe(150) // 200 - max(50, 10) = 150
  })

  it('nunca é negativo quando o disponível está abaixo do mínimo', () => {
    const surplus = calculateDonorSurplus({ onHand: 30, reserved: 0, safetyStock: 50, avgDailyDemand: 10 })
    expect(surplus).toBe(0)
  })

  it('reserved reduz o disponível antes de aplicar o piso', () => {
    const surplus = calculateDonorSurplus({ onHand: 200, reserved: 100, safetyStock: 50, avgDailyDemand: 10 })
    expect(surplus).toBe(50) // available=100, minimum=50, surplus=50
  })
})

describe('calculateCoverageHours', () => {
  it('calcula cobertura em horas', () => {
    expect(calculateCoverageHours(240, 240)).toBe(24) // 1 dia de demanda = 24h de cobertura
  })

  it('demanda zero retorna cobertura infinita', () => {
    expect(calculateCoverageHours(100, 0)).toBe(Number.POSITIVE_INFINITY)
  })
})
