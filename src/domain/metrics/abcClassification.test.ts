import { describe, expect, it } from 'vitest'
import { classifyAbc } from './abcClassification'

describe('classifyAbc (FORMULA_ABC_CLASSIFICATION_V1)', () => {
  it('classifica por contribuição cumulativa de valor anualizado, não por contagem de SKU', () => {
    // Cumulativo: 65% / 91% / 100% do valor total — cruza A, B e C nessa ordem.
    const result = classifyAbc([
      { sku: 'DOMINANT', avgDailyUnits: 36, sellingPrice: 50 },
      { sku: 'MID', avgDailyUnits: 14, sellingPrice: 50 },
      { sku: 'LOW', avgDailyUnits: 5, sellingPrice: 50 },
    ])

    const bySku = Object.fromEntries(result.map((r) => [r.sku, r]))
    expect(bySku.DOMINANT?.class).toBe('A')
    expect(bySku.MID?.class).toBe('B')
    expect(bySku.LOW?.class).toBe('C')
  })

  it('soma de todas as fatias cumulativas chega a 1', () => {
    const result = classifyAbc([
      { sku: 'A1', avgDailyUnits: 10, sellingPrice: 10 },
      { sku: 'A2', avgDailyUnits: 8, sellingPrice: 10 },
      { sku: 'A3', avgDailyUnits: 6, sellingPrice: 10 },
      { sku: 'A4', avgDailyUnits: 4, sellingPrice: 10 },
      { sku: 'A5', avgDailyUnits: 2, sellingPrice: 10 },
    ])
    const last = result[result.length - 1]
    expect(last?.cumulativeShare).toBeCloseTo(1)
  })

  it('não quebra com valor total zero (protege contra divisão por zero)', () => {
    const result = classifyAbc([
      { sku: 'ZERO1', avgDailyUnits: 0, sellingPrice: 10 },
      { sku: 'ZERO2', avgDailyUnits: 0, sellingPrice: 0 },
    ])
    expect(result.every((r) => r.class === 'C')).toBe(true)
  })

  it('caso de borda documentado: um único SKU responsável por >80% do valor cruza para B', () => {
    // Convenção adotada: o item cuja inclusão faz o cumulativo ULTRAPASSAR o
    // limiar pertence à classe seguinte, não à classe que ele encerra.
    // Ver docs/FORMULAS.md, seção de casos de borda.
    const result = classifyAbc([
      { sku: 'MEGA', avgDailyUnits: 1000, sellingPrice: 100 }, // ~85% do total
      { sku: 'REST', avgDailyUnits: 176, sellingPrice: 100 },
    ])
    const mega = result.find((r) => r.sku === 'MEGA')
    expect(mega?.cumulativeShare).toBeGreaterThan(ABC_A_CUMULATIVE_THRESHOLD_FOR_TEST)
    expect(mega?.class).toBe('B')
  })
})

const ABC_A_CUMULATIVE_THRESHOLD_FOR_TEST = 0.8
