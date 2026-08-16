import type { DistributionCenter, Store } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'
import { REGIONS } from './regions'

const STORE_CAPACITY_CLASSES: Store['capacityClass'][] = ['S', 'M', 'L']
/** ~30% pequenas, ~50% médias, ~20% grandes — poucas lojas grandes concentram volume. */
const STORE_CAPACITY_WEIGHTS = [0.3, 0.5, 0.2]

export function generateDistributionCenters(rng: Rng, count: number): DistributionCenter[] {
  return Array.from({ length: count }, (_, index) => {
    const region = REGIONS[index % REGIONS.length]
    if (!region) {
      throw new Error('generateDistributionCenters: REGIONS vazio')
    }
    return {
      id: `DC-${String(index + 1).padStart(2, '0')}`,
      name: `Centro de Distribuição ${index + 1}`,
      regionId: region.id,
      nodeType: 'DC' as const,
      throughputCapacityUnitsPerHour: rng.int(800, 1500),
      x: rng.int(80, 920),
      y: rng.int(80, 520),
    }
  })
}

export function generateStores(rng: Rng, count: number): Store[] {
  return Array.from({ length: count }, (_, index) => {
    const region = rng.pick(REGIONS)
    const capacityClass = rng.weightedPick(STORE_CAPACITY_CLASSES, STORE_CAPACITY_WEIGHTS)
    return {
      id: `STR-${String(index + 1).padStart(3, '0')}`,
      name: `Loja ${index + 1}`,
      regionId: region.id,
      nodeType: 'STORE' as const,
      capacityClass,
      x: rng.int(40, 960),
      y: rng.int(40, 560),
    }
  })
}

export const STORE_SIZE_DEMAND_MULTIPLIER: Record<Store['capacityClass'], number> = {
  S: 0.6,
  M: 1.0,
  L: 1.7,
}
