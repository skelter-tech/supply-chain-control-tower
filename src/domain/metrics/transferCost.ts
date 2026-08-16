/**
 * FORMULA_TRANSFER_COST_V1 — ver docs/FORMULAS.md.
 * transport_cost = fixed_dispatch_cost + distance * distance_cost_per_unit
 * handling_cost = units * unit_handling_cost
 */
export const FIXED_DISPATCH_COST = 80
export const DISTANCE_COST_PER_UNIT = 0.2
export const UNIT_HANDLING_COST = 0.6

export function calculateTransportCost(distance: number): number {
  return FIXED_DISPATCH_COST + Math.max(0, distance) * DISTANCE_COST_PER_UNIT
}

export function calculateHandlingCost(units: number): number {
  return Math.max(0, units) * UNIT_HANDLING_COST
}
