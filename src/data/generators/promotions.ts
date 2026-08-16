import type { DemandProfile, Promotion, Store } from '../../domain/entities'
import type { AbcClassificationResult } from '../../domain/metrics/abcClassification'
import type { Rng } from '../../simulation/random/seededRandom'

const MIN_PROMO_COUNT = 10
const MAX_PROMO_COUNT = 25

export function generatePromotions(
  rng: Rng,
  stores: Store[],
  abcResults: AbcClassificationResult[],
  referenceDate: string,
): Promotion[] {
  const eligibleSkus = abcResults.filter((r) => r.class === 'A' || r.class === 'B').map((r) => r.sku)
  if (eligibleSkus.length === 0) {
    return []
  }

  const promoCount = Math.min(
    eligibleSkus.length,
    rng.int(MIN_PROMO_COUNT, MAX_PROMO_COUNT),
  )
  const selectedSkus = rng.shuffle(eligibleSkus).slice(0, promoCount)

  const start = new Date(`${referenceDate}T00:00:00.000Z`)

  return selectedSkus.map((sku, index) => {
    const storeCount = rng.int(2, 6)
    const storeIds = rng.shuffle(stores.map((s) => s.id)).slice(0, storeCount)

    const startOffsetDays = rng.int(-2, 1)
    const durationDays = rng.int(3, 10)
    const startsAt = new Date(start.getTime() + startOffsetDays * 86_400_000)
    const endsAt = new Date(startsAt.getTime() + durationDays * 86_400_000)

    return {
      id: `PROMO-${String(index + 1).padStart(3, '0')}`,
      sku,
      storeIds,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      expectedDemandMultiplier: Math.round(rng.float(1.3, 2.5) * 100) / 100,
    }
  })
}

/** Aplica o promoMultiplier aos perfis de demanda cuja loja+SKU está numa promoção ativa. */
export function applyPromotionsToDemand(
  profiles: DemandProfile[],
  promotions: Promotion[],
): DemandProfile[] {
  const promoByStoreSku = new Map<string, Promotion>()
  for (const promo of promotions) {
    for (const storeId of promo.storeIds) {
      promoByStoreSku.set(`${storeId}::${promo.sku}`, promo)
    }
  }

  return profiles.map((profile) => {
    const promo = promoByStoreSku.get(`${profile.nodeId}::${profile.sku}`)
    if (!promo) {
      return profile
    }
    return { ...profile, promoMultiplier: promo.expectedDemandMultiplier }
  })
}
