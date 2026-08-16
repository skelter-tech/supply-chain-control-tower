/**
 * FORMULA_ABC_CLASSIFICATION_V1 — ver docs/FORMULAS.md.
 * annualized_sales_value = avg_daily_units * 365 * selling_price
 * Classe por contribuição cumulativa de valor (não por % de contagem de SKU).
 */
export type AbcClass = 'A' | 'B' | 'C'

export const ABC_A_CUMULATIVE_THRESHOLD = 0.8
export const ABC_B_CUMULATIVE_THRESHOLD = 0.95

export type AbcClassificationInput = {
  sku: string
  avgDailyUnits: number
  sellingPrice: number
}

export type AbcClassificationResult = {
  sku: string
  annualizedSalesValue: number
  cumulativeShare: number
  class: AbcClass
}

export function classifyAbc(items: readonly AbcClassificationInput[]): AbcClassificationResult[] {
  const withValue = items.map((item) => ({
    sku: item.sku,
    annualizedSalesValue: item.avgDailyUnits * 365 * item.sellingPrice,
  }))

  const total = withValue.reduce((sum, item) => sum + item.annualizedSalesValue, 0)
  const sorted = [...withValue].sort((a, b) => b.annualizedSalesValue - a.annualizedSalesValue)

  let cumulative = 0
  return sorted.map((item) => {
    cumulative += item.annualizedSalesValue
    const cumulativeShare = total > 0 ? cumulative / total : 0
    const abcClass: AbcClass =
      total <= 0
        ? 'C'
        : cumulativeShare <= ABC_A_CUMULATIVE_THRESHOLD
          ? 'A'
          : cumulativeShare <= ABC_B_CUMULATIVE_THRESHOLD
            ? 'B'
            : 'C'
    return {
      sku: item.sku,
      annualizedSalesValue: item.annualizedSalesValue,
      cumulativeShare,
      class: abcClass,
    }
  })
}
