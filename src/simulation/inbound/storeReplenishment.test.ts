import { describe, expect, it } from 'vitest'
import type { DistributionCenter, InboundOrder, InventoryPosition, Store } from '../../domain/entities'
import {
  buildStoreReplenishmentArrivals,
  REPLENISHMENT_HOUR,
  REPLENISHMENT_LEAD_TIME_HOURS,
} from './storeReplenishment'

const START = '2025-03-03T08:42:00.000Z'
const SKU = 'SKU-0001'

function dc(id: string, x: number): DistributionCenter {
  return { id, name: id, regionId: 'REG-1', nodeType: 'DC', throughputCapacityUnitsPerHour: 1000, x, y: 0 }
}

function dcPosition(nodeId: string, onHand: number, safetyStock = 10): InventoryPosition {
  return { nodeId, sku: SKU, onHand, reserved: 0, safetyStock, inboundConfirmed: 0 }
}

function store(id: string, x: number): Store {
  return { id, name: id, regionId: 'REG-1', nodeType: 'STORE', capacityClass: 'M', x, y: 0 }
}

function storePosition(nodeId: string, onHand: number): InventoryPosition {
  return { nodeId, sku: SKU, onHand, reserved: 0, safetyStock: 5, inboundConfirmed: 0 }
}

const flatDemand = () => 10 // avgDailyDemand=10 => target = 10*(96/24) = 40 unidades

describe('buildStoreReplenishmentArrivals', () => {
  it('repõe loja abaixo do alvo usando o excedente do CD mais próximo', () => {
    const arrivals = buildStoreReplenishmentArrivals({
      stores: [store('STR-001', 0)],
      distributionCenters: [dc('DC-01', 0)],
      inventoryPositions: [dcPosition('DC-01', 500, 10), storePosition('STR-001', 5)],
      inboundOrders: [],
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })

    expect(arrivals).toHaveLength(1)
    expect(arrivals[0]).toMatchObject({
      nodeId: 'STR-001',
      sku: SKU,
      arrivalHour: REPLENISHMENT_HOUR + REPLENISHMENT_LEAD_TIME_HOURS,
    })
    expect(arrivals[0]!.units).toBe(35) // shortfall = 40 - 5 = 35, CD tem de sobra
  })

  it('não repõe loja que já está no alvo ou acima', () => {
    const arrivals = buildStoreReplenishmentArrivals({
      stores: [store('STR-001', 0)],
      distributionCenters: [dc('DC-01', 0)],
      inventoryPositions: [dcPosition('DC-01', 500, 10), storePosition('STR-001', 100)],
      inboundOrders: [],
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })
    expect(arrivals).toHaveLength(0)
  })

  it('rateia proporcionalmente quando o CD não tem excedente pra cobrir toda a demanda', () => {
    const arrivals = buildStoreReplenishmentArrivals({
      stores: [store('STR-A', 0), store('STR-B', 0)],
      distributionCenters: [dc('DC-01', 0)], // disponível = 30-10 = 20
      inventoryPositions: [
        dcPosition('DC-01', 30, 10),
        storePosition('STR-A', 0), // shortfall 40
        storePosition('STR-B', 20), // shortfall 20
      ],
      inboundOrders: [],
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })
    // totalShortfall=60, disponível=20, fillRatio=1/3
    const byStore = Object.fromEntries(arrivals.map((a) => [a.nodeId, a.units]))
    expect(byStore['STR-A']).toBe(13) // round(40/3)
    expect(byStore['STR-B']).toBe(7) // round(20/3)
  })

  it('disrupção que atrasa o inbound do CD reduz (ou zera) a reposição da loja — efeito causal real', () => {
    const inboundOrders: InboundOrder[] = [
      {
        id: 'INB-1',
        supplierId: 'SUP-01',
        destinationNodeId: 'DC-01',
        sku: SKU,
        expectedUnits: 100,
        confirmedUnits: 100,
        expectedAt: '2025-03-03T20:42:00.000Z', // hora 12, dentro da janela de reposição (24h)
        status: 'DELAYED', // empurrado 72h pra frente pela disrupção
      },
    ]

    const withoutDisruption = buildStoreReplenishmentArrivals({
      stores: [store('STR-001', 0)],
      distributionCenters: [dc('DC-01', 0)],
      inventoryPositions: [dcPosition('DC-01', 10, 10), storePosition('STR-001', 0)],
      inboundOrders: inboundOrders.map((o) => ({ ...o, status: 'CONFIRMED' })),
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })

    const withDisruption = buildStoreReplenishmentArrivals({
      stores: [store('STR-001', 0)],
      distributionCenters: [dc('DC-01', 0)],
      inventoryPositions: [dcPosition('DC-01', 10, 10), storePosition('STR-001', 0)],
      inboundOrders,
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })

    const unitsWithout = withoutDisruption[0]?.units ?? 0
    const unitsWith = withDisruption[0]?.units ?? 0
    expect(unitsWith).toBeLessThan(unitsWithout)
  })

  it('atribui cada loja ao CD mais próximo', () => {
    const arrivals = buildStoreReplenishmentArrivals({
      stores: [store('STR-PERTO-DC2', 100)],
      distributionCenters: [dc('DC-01', 0), dc('DC-02', 100)],
      inventoryPositions: [
        dcPosition('DC-01', 0, 10),
        dcPosition('DC-02', 500, 10),
        storePosition('STR-PERTO-DC2', 0),
      ],
      inboundOrders: [],
      disruptionDelayHours: 72,
      startAt: START,
      avgDailyDemandByNodeSku: flatDemand,
    })
    expect(arrivals).toHaveLength(1) // só DC-02 tem excedente; se a loja fosse atribuída ao DC-01 (sem excedente), não haveria chegada
  })
})
