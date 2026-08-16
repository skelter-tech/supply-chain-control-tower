import type { DemandProfile, Product, Store } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'
import { STORE_SIZE_DEMAND_MULTIPLIER } from './network'

/** Curva horária típica de varejo (0h-23h), não normalizada ainda. ASSUMPTION compartilhada por todo o M1. */
const RETAIL_HOURLY_SHAPE = [
  0.1, 0.05, 0.05, 0.05, 0.05, 0.1, 0.3, 0.6, 1.0, 1.3, 1.5, 1.7, 1.9, 1.8, 1.6, 1.7, 1.9, 2.1, 2.0,
  1.6, 1.1, 0.7, 0.4, 0.2,
]

function normalizedHourlyWeights(): number[] {
  const total = RETAIL_HOURLY_SHAPE.reduce((sum, w) => sum + w, 0)
  return RETAIL_HOURLY_SHAPE.map((w) => w / total)
}

/** Domingo a sábado (índice 0 = domingo). Fim de semana mais forte, meio de semana mais fraco. ASSUMPTION. */
export const WEEKDAY_FACTORS = [1.3, 0.85, 0.9, 0.9, 0.95, 1.05, 1.3]

const BASE_DAILY_DEMAND = 3
const MIN_AVG_DAILY_DEMAND = 0.2
const MAX_AVG_DAILY_DEMAND = 60

export function generateDemandProfiles(
  rng: Rng,
  stores: Store[],
  products: Product[],
  demandWeightBySku: Map<string, number>,
): DemandProfile[] {
  const hourlyWeights = normalizedHourlyWeights()
  const profiles: DemandProfile[] = []

  for (const store of stores) {
    const storeSizeMultiplier = STORE_SIZE_DEMAND_MULTIPLIER[store.capacityClass]
    for (const product of products) {
      const weight = demandWeightBySku.get(product.sku) ?? 0.1
      const noise = rng.float(0.85, 1.15)
      const avgDailyDemand = Math.min(
        MAX_AVG_DAILY_DEMAND,
        Math.max(MIN_AVG_DAILY_DEMAND, weight * storeSizeMultiplier * BASE_DAILY_DEMAND * noise),
      )
      const demandStdDev = avgDailyDemand * rng.float(0.3, 0.5)

      profiles.push({
        nodeId: store.id,
        sku: product.sku,
        avgDailyDemand: Math.round(avgDailyDemand * 100) / 100,
        demandStdDev: Math.round(demandStdDev * 100) / 100,
        hourlyWeights,
        weekdayFactors: WEEKDAY_FACTORS,
      })
    }
  }

  return profiles
}
