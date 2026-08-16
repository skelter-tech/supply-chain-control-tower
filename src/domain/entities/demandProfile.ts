export type DemandProfile = {
  nodeId: string
  sku: string
  avgDailyDemand: number
  demandStdDev: number
  /** 24 pesos, um por hora do dia, soma aproximadamente 1. */
  hourlyWeights: number[]
  /** 7 fatores, um por dia da semana (0 = domingo). */
  weekdayFactors: number[]
  promoMultiplier?: number
}
