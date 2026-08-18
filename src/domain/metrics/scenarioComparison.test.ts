import { describe, expect, it } from 'vitest'
import { calculateMarginPreserved, calculateNetEconomicBenefit } from './scenarioComparison'

describe('calculateMarginPreserved (FORMULA_MARGIN_PRESERVED_V1)', () => {
  it('diferença entre a margem perdida em Do Nothing e no Recommended Plan', () => {
    expect(calculateMarginPreserved(1000, 400)).toBe(600)
  })

  it('pode ser negativo se o plano piorar a margem perdida (não deveria, mas a fórmula não esconde)', () => {
    expect(calculateMarginPreserved(400, 1000)).toBe(-600)
  })
})

describe('calculateNetEconomicBenefit (FORMULA_NET_ECONOMIC_BENEFIT_V1)', () => {
  it('subtrai o custo incremental de transporte/handling da margem preservada', () => {
    expect(calculateNetEconomicBenefit(600, 150)).toBe(450)
  })
})
