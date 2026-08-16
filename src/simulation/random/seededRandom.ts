/**
 * PRNG determinístico local (mulberry32). Mesma seed produz sempre a mesma
 * sequência — é o que garante que "Do Nothing" e "Recommended Plan" vejam a
 * mesma realização de demanda (seção 21 de docs/ARCHITECTURE.md).
 * Não é seguro para criptografia. É seguro para simulação reproduzível.
 */
export type Rng = {
  next: () => number
  int: (min: number, max: number) => number
  float: (min: number, max: number) => number
  pick: <T>(items: readonly T[]) => T
  weightedPick: <T>(items: readonly T[], weights: readonly number[]) => T
  gaussian: (mean: number, stdDev: number) => number
  shuffle: <T>(items: readonly T[]) => T[]
  bool: (probabilityTrue: number) => boolean
}

/** xfnv1a: string -> inteiro 32-bit, usado para transformar a seed textual em semente numérica. */
function hashSeed(seed: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRng(seed: string | number): Rng {
  const numericSeed = typeof seed === 'string' ? hashSeed(seed) : seed >>> 0
  const next = mulberry32(numericSeed)

  const float = (min: number, max: number): number => min + next() * (max - min)
  const int = (min: number, max: number): number => Math.floor(float(min, max + 1))

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('pick: lista vazia')
    }
    const index = int(0, items.length - 1)
    return items[index] as T
  }

  const weightedPick = <T>(items: readonly T[], weights: readonly number[]): T => {
    if (items.length === 0 || items.length !== weights.length) {
      throw new Error('weightedPick: items e weights precisam ter o mesmo tamanho, não-vazio')
    }
    const total = weights.reduce((sum, w) => sum + w, 0)
    let threshold = float(0, total)
    for (let i = 0; i < items.length; i++) {
      threshold -= weights[i] as number
      if (threshold <= 0) {
        return items[i] as T
      }
    }
    return items[items.length - 1] as T
  }

  const gaussian = (mean: number, stdDev: number): number => {
    const u1 = Math.max(next(), Number.EPSILON)
    const u2 = next()
    const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
    return mean + z0 * stdDev
  }

  const shuffle = <T>(items: readonly T[]): T[] => {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) {
      const j = int(0, i)
      const temp = result[i] as T
      result[i] = result[j] as T
      result[j] = temp
    }
    return result
  }

  const bool = (probabilityTrue: number): boolean => next() < probabilityTrue

  return { next, int, float, pick, weightedPick, gaussian, shuffle, bool }
}
