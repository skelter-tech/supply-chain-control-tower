/**
 * FORMULA_SAFETY_STOCK_V1 — ver docs/FORMULAS.md.
 * safety_stock = z * demand_std_dev * sqrt(lead_time_days)
 */
export const DEFAULT_SERVICE_LEVEL_Z = 1.65

export type SafetyStockInput = {
  demandStdDev: number
  leadTimeDays: number
  z?: number
}

export function calculateSafetyStock({
  demandStdDev,
  leadTimeDays,
  z = DEFAULT_SERVICE_LEVEL_Z,
}: SafetyStockInput): number {
  if (demandStdDev <= 0 || leadTimeDays <= 0) {
    return 0
  }
  return z * demandStdDev * Math.sqrt(leadTimeDays)
}
