import type { InboundOrder, InventoryPosition, Product } from '../../domain/entities'
import { calculateFillRate } from '../../domain/metrics/fillRate'
import { calculateLostGrossMargin, calculateLostRevenue, calculateLostSalesUnits } from '../../domain/metrics/lostSales'
import type { DemandRealization } from '../demand/demandRealization'
import { groupDemandByHour } from '../demand/demandRealization'
import { buildInboundArrivals, type SimulatedArrival } from '../inbound/inboundArrivals'

export type NodeSkuOutcome = {
  nodeId: string
  sku: string
  totalDemandUnits: number
  fulfilledUnits: number
  lostSalesUnits: number
  lostRevenue: number
  lostGrossMargin: number
  firstStockoutHour: number | null
}

export type HourlySnapshot = {
  hour: number
  demandUnits: number
  fulfilledUnits: number
  lostSalesUnits: number
}

export type SimulationKpis = {
  totalDemandUnits: number
  fulfilledUnits: number
  lostSalesUnits: number
  lostRevenue: number
  lostGrossMargin: number
  fillRate: number
  stockoutSkuStoreCount: number
  storesAtRisk: number
  earliestStockoutHour: number | null
}

export type SimulationResult = {
  seed: string
  startAt: string
  horizonHours: number
  nodeSkuOutcomes: NodeSkuOutcome[]
  hourly: HourlySnapshot[]
  finalInventory: Map<string, { onHand: number; reserved: number }>
  kpis: SimulationKpis
}

export type SimulateHorizonParams = {
  seed: string
  startAt: string
  horizonHours: number
  inventoryPositions: InventoryPosition[]
  inboundOrders: InboundOrder[]
  demandRealization: DemandRealization
  disruptionDelayHours: number
  products: Product[]
  /** Chegadas adicionais fora de InboundOrder — usado pelo branch "Recommended Plan" (M7) pra injetar transferências aceitas. */
  extraArrivals?: SimulatedArrival[]
}

function nodeSkuKey(nodeId: string, sku: string): string {
  return `${nodeId}::${sku}`
}

/**
 * Loop horário do motor de simulação (docs/ARCHITECTURE.md, seção 11).
 * "Do Nothing" e qualquer branch futuro ("Recommended Plan", M7) chamam
 * esta mesma função com a MESMA demandRealization pré-computada — só o
 * conjunto de inventoryPositions/inboundOrders (ações aplicadas) pode
 * diferir entre branches.
 */
export function simulateHorizon(params: SimulateHorizonParams): SimulationResult {
  const {
    seed,
    startAt,
    horizonHours,
    inventoryPositions,
    inboundOrders,
    demandRealization,
    disruptionDelayHours,
    products,
    extraArrivals = [],
  } = params

  const state = new Map<string, { onHand: number; reserved: number }>()
  for (const position of inventoryPositions) {
    state.set(nodeSkuKey(position.nodeId, position.sku), {
      onHand: position.onHand,
      reserved: position.reserved,
    })
  }

  const productsBySku = new Map(products.map((p) => [p.sku, p] as const))

  const arrivals = [
    ...buildInboundArrivals(inboundOrders, startAt, horizonHours, disruptionDelayHours),
    ...extraArrivals.filter((a) => a.arrivalHour < horizonHours),
  ]
  const arrivalsByHour = new Map<number, typeof arrivals>()
  for (const arrival of arrivals) {
    const bucket = arrivalsByHour.get(arrival.arrivalHour)
    if (bucket) {
      bucket.push(arrival)
    } else {
      arrivalsByHour.set(arrival.arrivalHour, [arrival])
    }
  }

  const demandByHour = groupDemandByHour(demandRealization)

  const outcomes = new Map<string, NodeSkuOutcome>()
  const hourly: HourlySnapshot[] = []

  for (let hour = 0; hour < horizonHours; hour++) {
    for (const arrival of arrivalsByHour.get(hour) ?? []) {
      const key = nodeSkuKey(arrival.nodeId, arrival.sku)
      const nodeState = state.get(key)
      if (!nodeState) {
        throw new Error(`simulateHorizon: chegada de inbound para posição inexistente (${key})`)
      }
      nodeState.onHand += arrival.units
    }

    let hourDemand = 0
    let hourFulfilled = 0
    let hourLost = 0

    for (const entry of demandByHour.get(hour) ?? []) {
      const key = nodeSkuKey(entry.nodeId, entry.sku)
      const nodeState = state.get(key)
      if (!nodeState) {
        throw new Error(`simulateHorizon: demanda para posição de inventário inexistente (${key})`)
      }

      const available = Math.max(0, nodeState.onHand - nodeState.reserved)
      const fulfilled = Math.min(entry.units, available)
      const lost = calculateLostSalesUnits(entry.units, available)
      nodeState.onHand -= fulfilled

      if (nodeState.onHand < 0) {
        throw new Error(`simulateHorizon: invariante violado, onHand negativo em ${key}`)
      }

      const product = productsBySku.get(entry.sku)
      const outcome =
        outcomes.get(key) ??
        ({
          nodeId: entry.nodeId,
          sku: entry.sku,
          totalDemandUnits: 0,
          fulfilledUnits: 0,
          lostSalesUnits: 0,
          lostRevenue: 0,
          lostGrossMargin: 0,
          firstStockoutHour: null,
        } satisfies NodeSkuOutcome)

      outcome.totalDemandUnits += entry.units
      outcome.fulfilledUnits += fulfilled
      outcome.lostSalesUnits += lost
      outcome.lostRevenue += product ? calculateLostRevenue(lost, product.sellingPrice) : 0
      outcome.lostGrossMargin += product ? calculateLostGrossMargin(lost, product.unitMargin) : 0
      if (lost > 0 && outcome.firstStockoutHour === null) {
        outcome.firstStockoutHour = hour
      }
      outcomes.set(key, outcome)

      hourDemand += entry.units
      hourFulfilled += fulfilled
      hourLost += lost
    }

    hourly.push({ hour, demandUnits: hourDemand, fulfilledUnits: hourFulfilled, lostSalesUnits: hourLost })
  }

  const nodeSkuOutcomes = [...outcomes.values()]
  const totalDemandUnits = nodeSkuOutcomes.reduce((sum, o) => sum + o.totalDemandUnits, 0)
  const fulfilledUnits = nodeSkuOutcomes.reduce((sum, o) => sum + o.fulfilledUnits, 0)
  const lostSalesUnits = nodeSkuOutcomes.reduce((sum, o) => sum + o.lostSalesUnits, 0)
  const lostRevenue = nodeSkuOutcomes.reduce((sum, o) => sum + o.lostRevenue, 0)
  const lostGrossMargin = nodeSkuOutcomes.reduce((sum, o) => sum + o.lostGrossMargin, 0)
  const stockedOut = nodeSkuOutcomes.filter((o) => o.lostSalesUnits > 0)
  const earliestStockoutHour = stockedOut.reduce<number | null>((earliest, o) => {
    if (o.firstStockoutHour === null) return earliest
    if (earliest === null) return o.firstStockoutHour
    return Math.min(earliest, o.firstStockoutHour)
  }, null)

  return {
    seed,
    startAt,
    horizonHours,
    nodeSkuOutcomes,
    hourly,
    finalInventory: state,
    kpis: {
      totalDemandUnits,
      fulfilledUnits,
      lostSalesUnits,
      lostRevenue: Math.round(lostRevenue * 100) / 100,
      lostGrossMargin: Math.round(lostGrossMargin * 100) / 100,
      fillRate: calculateFillRate(fulfilledUnits, totalDemandUnits),
      stockoutSkuStoreCount: stockedOut.length,
      storesAtRisk: new Set(stockedOut.map((o) => o.nodeId)).size,
      earliestStockoutHour,
    },
  }
}
