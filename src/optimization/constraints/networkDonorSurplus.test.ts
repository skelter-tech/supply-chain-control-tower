import { describe, expect, it } from 'vitest'
import type { DemandProfile, InventoryPosition } from '../../domain/entities'
import { calculateAvgDailyDemandForNode, calculateNetworkDonorSurplus } from './networkDonorSurplus'

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

function demandProfile(nodeId: string, avgDailyDemand: number): DemandProfile {
  return { nodeId, sku: 'SKU-0001', avgDailyDemand, demandStdDev: 2, hourlyWeights, weekdayFactors }
}

function position(nodeId: string, onHand: number, safetyStock = 5): InventoryPosition {
  return { nodeId, sku: 'SKU-0001', onHand, reserved: 0, safetyStock, inboundConfirmed: 0 }
}

describe('calculateAvgDailyDemandForNode', () => {
  it('loja usa a própria DemandProfile', () => {
    const profiles = [demandProfile('STR-001', 10), demandProfile('STR-002', 999)]
    const byNodeSku = new Map(profiles.map((p) => [`${p.nodeId}::${p.sku}`, p] as const))
    const result = calculateAvgDailyDemandForNode('STR-001', 'SKU-0001', new Set(), byNodeSku, new Map())
    expect(result).toBe(10)
  })

  it('CD usa a demanda agregada de rede', () => {
    const profiles = [demandProfile('STR-001', 10), demandProfile('STR-002', 20)]
    const byNodeSku = new Map(profiles.map((p) => [`${p.nodeId}::${p.sku}`, p] as const))
    const aggregate = new Map([['SKU-0001', { totalAvgDailyDemand: 30, combinedStdDev: 0 }]])
    const result = calculateAvgDailyDemandForNode('DC-01', 'SKU-0001', new Set(['DC-01']), byNodeSku, aggregate)
    expect(result).toBe(30)
  })
})

describe('calculateNetworkDonorSurplus', () => {
  it('calcula excedente por nó+sku pra toda a rede de uma vez', () => {
    const inventoryPositions: InventoryPosition[] = [position('STR-001', 5), position('STR-002', 200, 5)]
    const demandProfiles = [demandProfile('STR-001', 10), demandProfile('STR-002', 10)]

    const { surplusByNodeSku } = calculateNetworkDonorSurplus(inventoryPositions, demandProfiles, new Set())

    expect(surplusByNodeSku.get('STR-001::SKU-0001')).toBe(0)
    expect(surplusByNodeSku.get('STR-002::SKU-0001')).toBe(190) // 200 - max(5,10) = 190
  })
})
