import { describe, expect, it } from 'vitest'
import type { InboundOrder, InventoryPosition, Product } from '../../domain/entities'
import { generateDemandRealization } from '../demand/demandRealization'
import { simulateHorizon } from './simulateHorizon'

const START = '2025-03-03T08:42:00.000Z'

const product: Product = {
  sku: 'SKU-0001',
  description: 'Produto de teste',
  categoryId: 'CAT-TEST',
  supplierId: 'SUP-01',
  unitCost: 10,
  sellingPrice: 20,
  unitMargin: 10,
  casePack: 1,
}

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

describe('simulateHorizon', () => {
  it('consome estoque com a demanda e nunca fica negativo', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'STR-001', sku: 'SKU-0001', onHand: 50, reserved: 0, safetyStock: 10, inboundConfirmed: 0 },
    ]
    const demandRealization = generateDemandRealization(
      [{ nodeId: 'STR-001', sku: 'SKU-0001', avgDailyDemand: 240, demandStdDev: 20, hourlyWeights, weekdayFactors }],
      'seed-consume',
      START,
      72,
    )

    const result = simulateHorizon({
      seed: 'seed-consume',
      startAt: START,
      horizonHours: 72,
      inventoryPositions,
      inboundOrders: [],
      demandRealization,
      disruptionDelayHours: 72,
      products: [product],
    })

    const finalState = result.finalInventory.get('STR-001::SKU-0001')
    expect(finalState).toBeDefined()
    expect(finalState!.onHand).toBeGreaterThanOrEqual(0)
    expect(result.kpis.lostSalesUnits).toBeGreaterThan(0) // demanda alta, estoque baixo: deve faltar
  })

  it('aplica chegada de inbound atrasada (DELAYED) na hora certa', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'DC-01', sku: 'SKU-0001', onHand: 0, reserved: 0, safetyStock: 0, inboundConfirmed: 0 },
    ]
    const inboundOrders: InboundOrder[] = [
      {
        id: 'INB-1',
        supplierId: 'SUP-01',
        destinationNodeId: 'DC-01',
        sku: 'SKU-0001',
        expectedUnits: 100,
        confirmedUnits: 100,
        expectedAt: '2025-03-04T08:42:00.000Z', // hora 24 sem atraso
        status: 'DELAYED',
      },
    ]

    const result = simulateHorizon({
      seed: 'seed-arrival',
      startAt: START,
      horizonHours: 200,
      inventoryPositions,
      inboundOrders,
      demandRealization: new Map(),
      disruptionDelayHours: 72,
      products: [product],
    })

    // hora 24 + 72 de atraso = hora 96
    expect(result.finalInventory.get('DC-01::SKU-0001')?.onHand).toBe(100)
  })

  it('fill rate 1 e zero lost sales quando o estoque cobre toda a demanda', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'STR-001', sku: 'SKU-0001', onHand: 100_000, reserved: 0, safetyStock: 0, inboundConfirmed: 0 },
    ]
    const demandRealization = generateDemandRealization(
      [{ nodeId: 'STR-001', sku: 'SKU-0001', avgDailyDemand: 24, demandStdDev: 5, hourlyWeights, weekdayFactors }],
      'seed-cover',
      START,
      72,
    )

    const result = simulateHorizon({
      seed: 'seed-cover',
      startAt: START,
      horizonHours: 72,
      inventoryPositions,
      inboundOrders: [],
      demandRealization,
      disruptionDelayHours: 72,
      products: [product],
    })

    expect(result.kpis.lostSalesUnits).toBe(0)
    expect(result.kpis.fillRate).toBe(1)
  })

  it('reserved reduz o disponível para atender demanda', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'STR-001', sku: 'SKU-0001', onHand: 10, reserved: 10, safetyStock: 0, inboundConfirmed: 0 },
    ]
    const demandRealization: Map<string, number> = new Map([['STR-001::SKU-0001::0', 5]])

    const result = simulateHorizon({
      seed: 'seed-reserved',
      startAt: START,
      horizonHours: 1,
      inventoryPositions,
      inboundOrders: [],
      demandRealization,
      disruptionDelayHours: 72,
      products: [product],
    })

    // available = onHand(10) - reserved(10) = 0, então toda a demanda vira lost sales
    expect(result.kpis.lostSalesUnits).toBe(5)
    expect(result.finalInventory.get('STR-001::SKU-0001')?.onHand).toBe(10)
  })

  it('é reprodutível: mesma seed e mesmos inputs produzem o mesmo resultado', () => {
    const inventoryPositions: InventoryPosition[] = [
      { nodeId: 'STR-001', sku: 'SKU-0001', onHand: 30, reserved: 2, safetyStock: 5, inboundConfirmed: 0 },
    ]
    const demandRealization = generateDemandRealization(
      [{ nodeId: 'STR-001', sku: 'SKU-0001', avgDailyDemand: 20, demandStdDev: 5, hourlyWeights, weekdayFactors }],
      'seed-repro',
      START,
      72,
    )

    const run = () =>
      simulateHorizon({
        seed: 'seed-repro',
        startAt: START,
        horizonHours: 72,
        inventoryPositions,
        inboundOrders: [],
        demandRealization,
        disruptionDelayHours: 72,
        products: [product],
      })

    const resultA = run()
    const resultB = run()
    expect(resultA.kpis).toEqual(resultB.kpis)
    expect(resultA.hourly).toEqual(resultB.hourly)
  })
})
