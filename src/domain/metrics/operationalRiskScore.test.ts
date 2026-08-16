import { describe, expect, it } from 'vitest'
import { calculateOperationalRiskScore, RISK_SCORE_WEIGHTS } from './operationalRiskScore'

const BASE_INPUT = {
  firstStockoutHour: 36,
  horizonHours: 72,
  abcClass: 'B' as const,
  hasActivePromotion: false,
  marginAtRisk: 200,
  affectedStoreCountForSku: 1,
  networkSurplusForSku: 100,
}

describe('calculateOperationalRiskScore (FORMULA_OPERATIONAL_RISK_SCORE_V1)', () => {
  it('os pesos somam exatamente 1', () => {
    const total = Object.values(RISK_SCORE_WEIGHTS).reduce((sum, w) => sum + w, 0)
    expect(total).toBeCloseTo(1)
  })

  it('sempre retorna um inteiro entre 0 e 100', () => {
    const score = calculateOperationalRiskScore(BASE_INPUT)
    expect(Number.isInteger(score)).toBe(true)
    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
  })

  it('ruptura mais próxima (urgência maior) aumenta o score', () => {
    const soon = calculateOperationalRiskScore({ ...BASE_INPUT, firstStockoutHour: 2 })
    const later = calculateOperationalRiskScore({ ...BASE_INPUT, firstStockoutHour: 70 })
    expect(soon).toBeGreaterThan(later)
  })

  it('classe A pesa mais que classe C', () => {
    const classA = calculateOperationalRiskScore({ ...BASE_INPUT, abcClass: 'A' })
    const classC = calculateOperationalRiskScore({ ...BASE_INPUT, abcClass: 'C' })
    expect(classA).toBeGreaterThan(classC)
  })

  it('SKU em promoção ativa pesa mais que sem promoção', () => {
    const withPromo = calculateOperationalRiskScore({ ...BASE_INPUT, hasActivePromotion: true })
    const withoutPromo = calculateOperationalRiskScore({ ...BASE_INPUT, hasActivePromotion: false })
    expect(withPromo).toBeGreaterThan(withoutPromo)
  })

  it('mais margem em risco aumenta o score', () => {
    const highMargin = calculateOperationalRiskScore({ ...BASE_INPUT, marginAtRisk: 5000 })
    const lowMargin = calculateOperationalRiskScore({ ...BASE_INPUT, marginAtRisk: 10 })
    expect(highMargin).toBeGreaterThan(lowMargin)
  })

  it('mais lojas afetadas pelo mesmo SKU aumenta o score', () => {
    const many = calculateOperationalRiskScore({ ...BASE_INPUT, affectedStoreCountForSku: 10 })
    const one = calculateOperationalRiskScore({ ...BASE_INPUT, affectedStoreCountForSku: 1 })
    expect(many).toBeGreaterThan(one)
  })

  it('mais excedente disponível na rede (substituto) DIMINUI o score', () => {
    const plentySubstitute = calculateOperationalRiskScore({ ...BASE_INPUT, networkSurplusForSku: 10_000 })
    const noSubstitute = calculateOperationalRiskScore({ ...BASE_INPUT, networkSurplusForSku: 0 })
    expect(plentySubstitute).toBeLessThan(noSubstitute)
  })

  it('pior cenário possível satura perto de 100, melhor cenário fica baixo', () => {
    const worst = calculateOperationalRiskScore({
      firstStockoutHour: 0,
      horizonHours: 72,
      abcClass: 'A',
      hasActivePromotion: true,
      marginAtRisk: 1_000_000,
      affectedStoreCountForSku: 30,
      networkSurplusForSku: 0,
    })
    const best = calculateOperationalRiskScore({
      firstStockoutHour: 71,
      horizonHours: 72,
      abcClass: 'C',
      hasActivePromotion: false,
      marginAtRisk: 0,
      affectedStoreCountForSku: 1,
      networkSurplusForSku: 1_000_000,
    })
    expect(worst).toBeGreaterThan(90)
    expect(best).toBeLessThan(15)
  })
})
