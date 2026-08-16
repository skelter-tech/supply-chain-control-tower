import { describe, expect, it } from 'vitest'
import { createRng } from '../random/seededRandom'
import { samplePoisson } from './poissonSampler'

describe('samplePoisson', () => {
  it('retorna sempre 0 para lambda <= 0', () => {
    const rng = createRng('poisson-zero')
    expect(samplePoisson(rng, 0)).toBe(0)
    expect(samplePoisson(rng, -5)).toBe(0)
  })

  it('nunca retorna valor negativo', () => {
    const rng = createRng('poisson-nonneg')
    for (let i = 0; i < 500; i++) {
      expect(samplePoisson(rng, 3.2)).toBeGreaterThanOrEqual(0)
    }
  })

  it('a média das amostras converge para lambda', () => {
    const rng = createRng('poisson-mean')
    const lambda = 2.5
    const samples = Array.from({ length: 20_000 }, () => samplePoisson(rng, lambda))
    const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length
    expect(mean).toBeGreaterThan(lambda - 0.15)
    expect(mean).toBeLessThan(lambda + 0.15)
  })

  it('é determinístico para a mesma seed', () => {
    const rngA = createRng('poisson-repro')
    const rngB = createRng('poisson-repro')
    const samplesA = Array.from({ length: 100 }, () => samplePoisson(rngA, 1.8))
    const samplesB = Array.from({ length: 100 }, () => samplePoisson(rngB, 1.8))
    expect(samplesA).toEqual(samplesB)
  })
})
