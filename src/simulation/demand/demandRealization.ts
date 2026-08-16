import type { DemandProfile } from '../../domain/entities'
import { createRng } from '../random/seededRandom'
import { samplePoisson } from './poissonSampler'

/**
 * Demanda realizada por nó+SKU+hora, pré-computada UMA ÚNICA VEZ a partir da
 * seed. "Do Nothing" e "Recommended Plan" consomem exatamente o mesmo mapa —
 * é o que garante a integridade de comparação de cenário (seção 21 de
 * docs/ARCHITECTURE.md). Nunca gerar demanda dentro do loop do motor.
 */
export type DemandRealization = Map<string, number>

export function demandRealizationKey(nodeId: string, sku: string, hour: number): string {
  return `${nodeId}::${sku}::${hour}`
}

export type HourlyDemandEntry = { nodeId: string; sku: string; units: number }

/** Reagrupa a realização plana por hora, para consumo eficiente pelo motor de simulação. */
export function groupDemandByHour(realization: DemandRealization): Map<number, HourlyDemandEntry[]> {
  const byHour = new Map<number, HourlyDemandEntry[]>()
  for (const [key, units] of realization) {
    const parts = key.split('::')
    const nodeId = parts[0]
    const sku = parts[1]
    const hour = Number(parts[2])
    if (!nodeId || !sku || Number.isNaN(hour)) {
      throw new Error(`groupDemandByHour: chave inválida "${key}"`)
    }
    const bucket = byHour.get(hour)
    if (bucket) {
      bucket.push({ nodeId, sku, units })
    } else {
      byHour.set(hour, [{ nodeId, sku, units }])
    }
  }
  return byHour
}

export function generateDemandRealization(
  demandProfiles: DemandProfile[],
  seed: string,
  startAt: string,
  horizonHours: number,
): DemandRealization {
  const rng = createRng(`${seed}::demand-realization`)
  const startMs = new Date(startAt).getTime()
  const realization: DemandRealization = new Map()

  for (const profile of demandProfiles) {
    for (let hour = 0; hour < horizonHours; hour++) {
      const timestamp = new Date(startMs + hour * 3_600_000)
      const weekday = timestamp.getUTCDay()
      const hourOfDay = timestamp.getUTCHours()
      const weekdayFactor = profile.weekdayFactors[weekday] ?? 1
      const hourlyWeight = profile.hourlyWeights[hourOfDay] ?? 0
      const promoMultiplier = profile.promoMultiplier ?? 1

      const expectedUnits = profile.avgDailyDemand * weekdayFactor * hourlyWeight * promoMultiplier
      const units = samplePoisson(rng, expectedUnits)

      if (units > 0) {
        realization.set(demandRealizationKey(profile.nodeId, profile.sku, hour), units)
      }
    }
  }

  return realization
}
