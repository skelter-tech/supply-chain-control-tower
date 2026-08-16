/**
 * FORMULA_NET_TRANSFER_BENEFIT_V1 — ver docs/FORMULAS.md.
 * net_transfer_benefit = expected_margin_preserved - transport_cost - handling_cost - estimated_source_risk_cost
 * `estimated_source_risk_cost` é 0 no MVP: a proteção de cobertura do
 * doador (FORMULA_DONOR_SURPLUS_V1) já impede o doador de ficar exposto,
 * então o risco residual do doador não é modelado nesta versão.
 */
export type NetTransferBenefitInput = {
  expectedMarginPreserved: number
  transportCost: number
  handlingCost: number
  estimatedSourceRiskCost?: number
}

export function calculateNetTransferBenefit({
  expectedMarginPreserved,
  transportCost,
  handlingCost,
  estimatedSourceRiskCost = 0,
}: NetTransferBenefitInput): number {
  return expectedMarginPreserved - transportCost - handlingCost - estimatedSourceRiskCost
}
