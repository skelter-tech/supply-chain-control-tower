/**
 * FORMULA_DONOR_SURPLUS_V1 — ver docs/FORMULAS.md.
 * donor_minimum_units = max(safety_stock, minimum_coverage_hours * avg_hourly_demand)
 * donor_surplus = max(0, available_inventory - donor_minimum_units)
 */
export const MINIMUM_DONOR_COVERAGE_HOURS = 24

export type DonorSurplusInput = {
  onHand: number
  reserved: number
  safetyStock: number
  avgDailyDemand: number
  minimumCoverageHours?: number
}

export function calculateDonorMinimumUnits(
  safetyStock: number,
  avgDailyDemand: number,
  minimumCoverageHours: number = MINIMUM_DONOR_COVERAGE_HOURS,
): number {
  const avgHourlyDemand = Math.max(0, avgDailyDemand) / 24
  return Math.max(safetyStock, minimumCoverageHours * avgHourlyDemand)
}

export function calculateDonorSurplus(input: DonorSurplusInput): number {
  const available = Math.max(0, input.onHand - input.reserved)
  const donorMinimumUnits = calculateDonorMinimumUnits(
    input.safetyStock,
    input.avgDailyDemand,
    input.minimumCoverageHours,
  )
  return Math.max(0, available - donorMinimumUnits)
}

/** FORMULA_COVERAGE_HOURS_V1 — cobertura, em horas, de uma quantidade disponível. */
export function calculateCoverageHours(availableUnits: number, avgDailyDemand: number): number {
  if (avgDailyDemand <= 0) {
    return Number.POSITIVE_INFINITY
  }
  return (Math.max(0, availableUnits) / avgDailyDemand) * 24
}
