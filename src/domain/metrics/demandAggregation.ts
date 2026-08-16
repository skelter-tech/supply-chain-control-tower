import type { DemandProfile } from '../entities'

export type SkuDemandAggregate = { totalAvgDailyDemand: number; combinedStdDev: number }

/**
 * Agrega avgDailyDemand/demandStdDev de todas as lojas por SKU. Usado tanto
 * para dimensionar safety stock de DC (M1) quanto para converter "cobertura"
 * de um doador que não vende direto ao consumidor (M4).
 */
export function aggregateDemandBySku(demandProfiles: DemandProfile[]): Map<string, SkuDemandAggregate> {
  const bySku = new Map<string, SkuDemandAggregate>()
  for (const profile of demandProfiles) {
    const current = bySku.get(profile.sku) ?? { totalAvgDailyDemand: 0, combinedStdDev: 0 }
    bySku.set(profile.sku, {
      totalAvgDailyDemand: current.totalAvgDailyDemand + profile.avgDailyDemand,
      // Somando variâncias assumindo lojas aproximadamente independentes.
      combinedStdDev: Math.sqrt(current.combinedStdDev ** 2 + profile.demandStdDev ** 2),
    })
  }
  return bySku
}
