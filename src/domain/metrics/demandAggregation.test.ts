import { describe, expect, it } from 'vitest'
import type { DemandProfile } from '../entities'
import { aggregateDemandBySku } from './demandAggregation'

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

function profile(nodeId: string, sku: string, avgDailyDemand: number, demandStdDev: number): DemandProfile {
  return { nodeId, sku, avgDailyDemand, demandStdDev, hourlyWeights, weekdayFactors }
}

describe('aggregateDemandBySku', () => {
  it('soma avgDailyDemand entre lojas para o mesmo SKU', () => {
    const result = aggregateDemandBySku([
      profile('STR-001', 'SKU-0001', 10, 3),
      profile('STR-002', 'SKU-0001', 5, 2),
    ])
    expect(result.get('SKU-0001')?.totalAvgDailyDemand).toBe(15)
  })

  it('combina desvio padrão como soma de variâncias (independência assumida)', () => {
    const result = aggregateDemandBySku([
      profile('STR-001', 'SKU-0001', 10, 3),
      profile('STR-002', 'SKU-0001', 5, 4),
    ])
    expect(result.get('SKU-0001')?.combinedStdDev).toBeCloseTo(5) // sqrt(3^2+4^2)=5
  })

  it('mantém SKUs separados', () => {
    const result = aggregateDemandBySku([
      profile('STR-001', 'SKU-0001', 10, 3),
      profile('STR-001', 'SKU-0002', 7, 1),
    ])
    expect(result.size).toBe(2)
  })
})
