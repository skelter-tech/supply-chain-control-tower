/**
 * FORMULA_LOST_SALES_V1 — lost_sales_units = max(0, demand_units - available)
 * FORMULA_LOST_REVENUE_V1 — lost_revenue = lost_sales_units * selling_price
 * FORMULA_LOST_MARGIN_V1 — lost_gross_margin = lost_sales_units * unit_margin
 * Ver docs/FORMULAS.md.
 */
export function calculateLostSalesUnits(demandUnits: number, availableInventory: number): number {
  return Math.max(0, demandUnits - Math.max(0, availableInventory))
}

export function calculateLostRevenue(lostSalesUnits: number, sellingPrice: number): number {
  return Math.max(0, lostSalesUnits) * sellingPrice
}

export function calculateLostGrossMargin(lostSalesUnits: number, unitMargin: number): number {
  return Math.max(0, lostSalesUnits) * unitMargin
}
