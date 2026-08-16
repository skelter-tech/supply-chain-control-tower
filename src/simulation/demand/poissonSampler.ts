import type { Rng } from '../random/seededRandom'

/**
 * Amostra de Poisson via algoritmo de Knuth. Determinística (usa o rng
 * seedado), sempre retorna inteiro >= 0. Adequada para lambda pequeno
 * (demanda horária por loja/SKU raramente passa de poucas unidades).
 */
export function samplePoisson(rng: Rng, lambda: number): number {
  if (lambda <= 0) {
    return 0
  }
  const limit = Math.exp(-lambda)
  let product = 1
  let count = 0
  do {
    count += 1
    product *= rng.next()
  } while (product > limit)
  return count - 1
}
