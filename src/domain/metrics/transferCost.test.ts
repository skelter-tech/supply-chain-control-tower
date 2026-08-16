import { describe, expect, it } from 'vitest'
import {
  calculateHandlingCost,
  calculateTransportCost,
  DISTANCE_COST_PER_UNIT,
  FIXED_DISPATCH_COST,
  UNIT_HANDLING_COST,
} from './transferCost'

describe('calculateTransportCost', () => {
  it('distância zero cobra só o despacho fixo', () => {
    expect(calculateTransportCost(0)).toBe(FIXED_DISPATCH_COST)
  })

  it('soma o componente de distância', () => {
    expect(calculateTransportCost(100)).toBeCloseTo(FIXED_DISPATCH_COST + 100 * DISTANCE_COST_PER_UNIT)
  })
})

describe('calculateHandlingCost', () => {
  it('multiplica unidades pelo custo unitário de handling', () => {
    expect(calculateHandlingCost(50)).toBeCloseTo(50 * UNIT_HANDLING_COST)
  })

  it('protege contra unidades negativas', () => {
    expect(calculateHandlingCost(-10)).toBe(0)
  })
})
