import type { AbcClass } from './abcClassification'

/**
 * FORMULA_OPERATIONAL_RISK_SCORE_V1 — ver docs/FORMULAS.md.
 * Score 0-100 explicável, NÃO é uma probabilidade estatística — é uma
 * combinação ponderada de sinais operacionais normalizados.
 */
export const RISK_SCORE_WEIGHTS = {
  urgency: 0.3,
  abcClass: 0.2,
  promotion: 0.15,
  marginAtRisk: 0.2,
  storesAffected: 0.1,
  lackOfSubstitute: 0.05,
} as const

const ABC_CLASS_WEIGHT: Record<AbcClass, number> = { A: 1, B: 0.6, C: 0.3 }

/** ASSUMPTION: constantes de referência que saturam cada fator em ~1. Documentadas em docs/FORMULAS.md. */
export const MARGIN_AT_RISK_REFERENCE = 500
export const NETWORK_SURPLUS_REFERENCE = 200
export const STORES_AFFECTED_REFERENCE = 5

export type OperationalRiskScoreInput = {
  /** Hora (desde o início do horizonte) em que a primeira ruptura ocorre para este SKU-loja. */
  firstStockoutHour: number
  horizonHours: number
  abcClass: AbcClass
  hasActivePromotion: boolean
  marginAtRisk: number
  /** Quantas lojas (incluindo esta) estão em risco para o mesmo SKU. */
  affectedStoreCountForSku: number
  /** Excedente livre-para-mover deste SKU em OUTROS nós da rede (não inclui a própria loja). */
  networkSurplusForSku: number
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function calculateOperationalRiskScore(input: OperationalRiskScoreInput): number {
  const urgency = clamp01(1 - input.firstStockoutHour / input.horizonHours)
  const abcWeight = ABC_CLASS_WEIGHT[input.abcClass]
  const promotionFactor = input.hasActivePromotion ? 1 : 0
  const marginFactor = input.marginAtRisk / (input.marginAtRisk + MARGIN_AT_RISK_REFERENCE)
  const storesAffectedFactor = clamp01(input.affectedStoreCountForSku / STORES_AFFECTED_REFERENCE)
  const lackOfSubstituteFactor = 1 - clamp01(input.networkSurplusForSku / NETWORK_SURPLUS_REFERENCE)

  const weighted =
    RISK_SCORE_WEIGHTS.urgency * urgency +
    RISK_SCORE_WEIGHTS.abcClass * abcWeight +
    RISK_SCORE_WEIGHTS.promotion * promotionFactor +
    RISK_SCORE_WEIGHTS.marginAtRisk * marginFactor +
    RISK_SCORE_WEIGHTS.storesAffected * storesAffectedFactor +
    RISK_SCORE_WEIGHTS.lackOfSubstitute * lackOfSubstituteFactor

  return Math.round(clamp01(weighted) * 100)
}
