import type { DistributionCenter, InboundOrder, InventoryPosition, Store } from '../../domain/entities'
import { calculateNetworkDistance } from '../../domain/metrics/networkDistance'
import { buildInboundArrivals, type SimulatedArrival } from './inboundArrivals'

export const REPLENISHMENT_HOUR = 24
export const REPLENISHMENT_LEAD_TIME_HOURS = 4
export const REPLENISHMENT_TARGET_COVERAGE_HOURS = 96

function nearestDcId(point: { x: number; y: number }, distributionCenters: DistributionCenter[]): string | null {
  let bestId: string | null = null
  let bestDistance = Number.POSITIVE_INFINITY
  for (const dc of distributionCenters) {
    const distance = calculateNetworkDistance(point, dc)
    if (distance < bestDistance) {
      bestDistance = distance
      bestId = dc.id
    }
  }
  return bestId
}

export type BuildStoreReplenishmentArrivalsParams = {
  stores: Store[]
  distributionCenters: DistributionCenter[]
  inventoryPositions: InventoryPosition[]
  inboundOrders: InboundOrder[]
  disruptionDelayHours: number
  startAt: string
  avgDailyDemandByNodeSku: (nodeId: string, sku: string) => number
}

/**
 * Reposição de rotina CD→loja, injetada UMA vez na hora `REPLENISHMENT_HOUR`
 * (representa a entrega periódica que já estaria a caminho). Sem isso, uma
 * loja nunca recebe nada em 72h e esgota mesmo sem disrupção nenhuma — o
 * que apagava o efeito causal da disrupção no "Do Nothing" (toda loja
 * aparecia "em risco" com ou sem atraso de fornecedor).
 *
 * O CD só embarca o que sobra acima do próprio safety stock, calculado já
 * COM as chegadas de inbound (possivelmente atrasadas pela disrupção) até
 * `REPLENISHMENT_HOUR`. Se a demanda de reposição das lojas excede o que o
 * CD pode ceder, o excedente é rateado proporcionalmente — é exatamente
 * aqui que a disrupção do fornecedor vira risco real de ruptura em loja.
 */
export function buildStoreReplenishmentArrivals(params: BuildStoreReplenishmentArrivalsParams): SimulatedArrival[] {
  const {
    stores,
    distributionCenters,
    inventoryPositions,
    inboundOrders,
    disruptionDelayHours,
    startAt,
    avgDailyDemandByNodeSku,
  } = params

  const positionByNodeSku = new Map(inventoryPositions.map((p) => [`${p.nodeId}::${p.sku}`, p] as const))

  const dcInboundByHour = buildInboundArrivals(
    inboundOrders,
    startAt,
    REPLENISHMENT_HOUR + 1,
    disruptionDelayHours,
  ).filter((a) => a.arrivalHour <= REPLENISHMENT_HOUR)

  const storesByNearestDc = new Map<string, Store[]>()
  for (const store of stores) {
    const dcId = nearestDcId(store, distributionCenters)
    if (!dcId) continue
    const list = storesByNearestDc.get(dcId)
    if (list) list.push(store)
    else storesByNearestDc.set(dcId, [store])
  }

  const skusByDc = new Map<string, Set<string>>()
  const dcIds = new Set(distributionCenters.map((dc) => dc.id))
  for (const position of inventoryPositions) {
    if (!dcIds.has(position.nodeId)) continue
    const set = skusByDc.get(position.nodeId) ?? new Set<string>()
    set.add(position.sku)
    skusByDc.set(position.nodeId, set)
  }

  const arrivals: SimulatedArrival[] = []

  for (const dc of distributionCenters) {
    const servedStores = storesByNearestDc.get(dc.id) ?? []
    const skus = skusByDc.get(dc.id) ?? new Set<string>()

    for (const sku of skus) {
      const dcPosition = positionByNodeSku.get(`${dc.id}::${sku}`)
      if (!dcPosition) continue

      const arrivedByHour = dcInboundByHour
        .filter((a) => a.nodeId === dc.id && a.sku === sku)
        .reduce((sum, a) => sum + a.units, 0)
      const dcOnHandAtHour = dcPosition.onHand + arrivedByHour
      const dcAvailableToShip = Math.max(0, dcOnHandAtHour - dcPosition.reserved - dcPosition.safetyStock)
      if (dcAvailableToShip <= 0) continue

      const shortfallByStore = new Map<string, number>()
      let totalShortfall = 0
      for (const store of servedStores) {
        const storePosition = positionByNodeSku.get(`${store.id}::${sku}`)
        if (!storePosition) continue
        const avgDailyDemand = avgDailyDemandByNodeSku(store.id, sku)
        const targetOnHand = avgDailyDemand * (REPLENISHMENT_TARGET_COVERAGE_HOURS / 24)
        const shortfall = Math.max(0, targetOnHand - storePosition.onHand)
        if (shortfall > 0) {
          shortfallByStore.set(store.id, shortfall)
          totalShortfall += shortfall
        }
      }
      if (totalShortfall <= 0) continue

      const fillRatio = Math.min(1, dcAvailableToShip / totalShortfall)
      for (const [storeId, shortfall] of shortfallByStore) {
        const units = Math.round(shortfall * fillRatio)
        if (units > 0) {
          arrivals.push({
            nodeId: storeId,
            sku,
            units,
            arrivalHour: REPLENISHMENT_HOUR + REPLENISHMENT_LEAD_TIME_HOURS,
          })
        }
      }
    }
  }

  return arrivals
}
