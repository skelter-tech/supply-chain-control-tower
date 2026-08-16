import { describe, expect, it } from 'vitest'
import { createRng } from './seededRandom'

describe('createRng', () => {
  it('produz a mesma sequência para a mesma seed', () => {
    const a = createRng('DEMO_SUPPLIER_DELAY_001')
    const b = createRng('DEMO_SUPPLIER_DELAY_001')

    const sequenceA = Array.from({ length: 20 }, () => a.next())
    const sequenceB = Array.from({ length: 20 }, () => b.next())

    expect(sequenceA).toEqual(sequenceB)
  })

  it('produz sequências diferentes para seeds diferentes', () => {
    const a = createRng('seed-a')
    const b = createRng('seed-b')

    const sequenceA = Array.from({ length: 10 }, () => a.next())
    const sequenceB = Array.from({ length: 10 }, () => b.next())

    expect(sequenceA).not.toEqual(sequenceB)
  })

  it('next() sempre retorna valores em [0, 1)', () => {
    const rng = createRng('range-check')
    for (let i = 0; i < 1000; i++) {
      const value = rng.next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('int(min, max) é inclusivo nos dois extremos', () => {
    const rng = createRng('int-check')
    const values = new Set<number>()
    for (let i = 0; i < 500; i++) {
      values.add(rng.int(1, 3))
    }
    expect([...values].sort()).toEqual([1, 2, 3])
  })

  it('weightedPick nunca escolhe item com peso zero quando há alternativa', () => {
    const rng = createRng('weighted-check')
    const results = new Set<string>()
    for (let i = 0; i < 200; i++) {
      results.add(rng.weightedPick(['a', 'b', 'c'], [1, 0, 1]))
    }
    expect(results.has('b')).toBe(false)
  })

  it('shuffle preserva os elementos, só muda a ordem', () => {
    const rng = createRng('shuffle-check')
    const original = [1, 2, 3, 4, 5]
    const shuffled = rng.shuffle(original)
    expect(shuffled).toHaveLength(original.length)
    expect([...shuffled].sort()).toEqual(original)
  })
})
