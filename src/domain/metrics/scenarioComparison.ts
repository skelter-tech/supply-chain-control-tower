/**
 * FORMULA_MARGIN_PRESERVED_V1 — ver docs/FORMULAS.md.
 * margin_preserved = lost_gross_margin_do_nothing - lost_gross_margin_recommended_plan
 */
export function calculateMarginPreserved(lostGrossMarginDoNothing: number, lostGrossMarginRecommendedPlan: number): number {
  return lostGrossMarginDoNothing - lostGrossMarginRecommendedPlan
}

/**
 * FORMULA_NET_ECONOMIC_BENEFIT_V1 — ver docs/FORMULAS.md.
 * net_economic_benefit = margin_preserved - incremental_transfer_and_handling_cost
 */
export function calculateNetEconomicBenefit(marginPreserved: number, incrementalTransferAndHandlingCost: number): number {
  return marginPreserved - incrementalTransferAndHandlingCost
}
