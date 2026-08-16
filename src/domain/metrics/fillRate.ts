/**
 * FORMULA_FILL_RATE_V1 — fill_rate = fulfilled_demand_units / total_demand_units.
 * Ver docs/FORMULAS.md.
 */
export function calculateFillRate(fulfilledUnits: number, totalDemandUnits: number): number {
  if (totalDemandUnits <= 0) {
    return 1
  }
  return fulfilledUnits / totalDemandUnits
}
