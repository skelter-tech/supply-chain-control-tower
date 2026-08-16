import { describe, expect, it } from 'vitest'
import { calculateNetTransferBenefit } from './transferBenefit'

describe('calculateNetTransferBenefit (FORMULA_NET_TRANSFER_BENEFIT_V1)', () => {
  it('subtrai custos da margem preservada', () => {
    const result = calculateNetTransferBenefit({
      expectedMarginPreserved: 500,
      transportCost: 100,
      handlingCost: 50,
    })
    expect(result).toBe(350)
  })

  it('pode ser negativo (transferência economicamente irracional)', () => {
    const result = calculateNetTransferBenefit({
      expectedMarginPreserved: 30,
      transportCost: 100,
      handlingCost: 50,
    })
    expect(result).toBeLessThan(0)
  })

  it('aceita custo de risco de origem opcional', () => {
    const result = calculateNetTransferBenefit({
      expectedMarginPreserved: 500,
      transportCost: 100,
      handlingCost: 50,
      estimatedSourceRiskCost: 20,
    })
    expect(result).toBe(330)
  })
})
