import type {
  DemandProfile,
  DistributionCenter,
  InboundOrder,
  InventoryPosition,
  Product,
  Promotion,
  Store,
  Supplier,
} from '../entities'

export type WorldValidationInput = {
  distributionCenters: DistributionCenter[]
  stores: Store[]
  suppliers: Supplier[]
  products: Product[]
  demandProfiles: DemandProfile[]
  promotions: Promotion[]
  inventoryPositions: InventoryPosition[]
  inboundOrders: InboundOrder[]
}

const HOURLY_WEIGHTS_SUM_TOLERANCE = 0.02
const WEEKDAY_FACTOR_MIN = 0.3
const WEEKDAY_FACTOR_MAX = 3

/**
 * Validação de dados sintéticos (docs/ARCHITECTURE.md, seção 44). Retorna a
 * lista de violações — vazia significa dataset válido. Nunca lança por si
 * só: quem chama decide se falha rápido (dev) ou apenas registra.
 */
export function validateWorld(world: WorldValidationInput): string[] {
  const violations: string[] = []

  const nodeIds = new Set([
    ...world.distributionCenters.map((d) => d.id),
    ...world.stores.map((s) => s.id),
  ])
  const supplierIds = new Set(world.suppliers.map((s) => s.id))
  const skus = new Set(world.products.map((p) => p.sku))

  for (const product of world.products) {
    if (product.sellingPrice < 0) violations.push(`Product ${product.sku}: sellingPrice negativo`)
    if (product.unitCost < 0) violations.push(`Product ${product.sku}: unitCost negativo`)
    if (product.casePack < 1) violations.push(`Product ${product.sku}: casePack < 1`)
    if (!supplierIds.has(product.supplierId)) {
      violations.push(`Product ${product.sku}: supplierId órfão (${product.supplierId})`)
    }
    const expectedMargin = Math.round((product.sellingPrice - product.unitCost) * 100) / 100
    if (Math.abs(expectedMargin - product.unitMargin) > 0.01) {
      violations.push(`Product ${product.sku}: unitMargin inconsistente com sellingPrice - unitCost`)
    }
    if (product.sellingPrice <= product.unitCost) {
      violations.push(`Product ${product.sku}: sellingPrice não é maior que unitCost`)
    }
  }

  for (const supplier of world.suppliers) {
    if (supplier.reliability < 0 || supplier.reliability > 1) {
      violations.push(`Supplier ${supplier.id}: reliability fora de [0,1]`)
    }
  }

  for (const position of world.inventoryPositions) {
    if (position.onHand < 0) violations.push(`InventoryPosition ${position.nodeId}/${position.sku}: onHand negativo`)
    if (position.reserved < 0) violations.push(`InventoryPosition ${position.nodeId}/${position.sku}: reserved negativo`)
    if (position.safetyStock < 0) violations.push(`InventoryPosition ${position.nodeId}/${position.sku}: safetyStock negativo`)
    if (!nodeIds.has(position.nodeId)) violations.push(`InventoryPosition: nodeId órfão (${position.nodeId})`)
    if (!skus.has(position.sku)) violations.push(`InventoryPosition: sku órfão (${position.sku})`)
  }

  for (const profile of world.demandProfiles) {
    if (!nodeIds.has(profile.nodeId)) violations.push(`DemandProfile: nodeId órfão (${profile.nodeId})`)
    if (!skus.has(profile.sku)) violations.push(`DemandProfile: sku órfão (${profile.sku})`)
    const hourlySum = profile.hourlyWeights.reduce((sum, w) => sum + w, 0)
    if (Math.abs(hourlySum - 1) > HOURLY_WEIGHTS_SUM_TOLERANCE) {
      violations.push(`DemandProfile ${profile.nodeId}/${profile.sku}: hourlyWeights não soma ~1 (${hourlySum.toFixed(3)})`)
    }
    if (profile.hourlyWeights.length !== 24) {
      violations.push(`DemandProfile ${profile.nodeId}/${profile.sku}: hourlyWeights não tem 24 posições`)
    }
    if (profile.weekdayFactors.length !== 7) {
      violations.push(`DemandProfile ${profile.nodeId}/${profile.sku}: weekdayFactors não tem 7 posições`)
    }
    for (const factor of profile.weekdayFactors) {
      if (factor < WEEKDAY_FACTOR_MIN || factor > WEEKDAY_FACTOR_MAX) {
        violations.push(`DemandProfile ${profile.nodeId}/${profile.sku}: weekdayFactor fora de faixa sã (${factor})`)
      }
    }
  }

  for (const promo of world.promotions) {
    if (!skus.has(promo.sku)) violations.push(`Promotion ${promo.id}: sku órfão (${promo.sku})`)
    for (const storeId of promo.storeIds) {
      if (!nodeIds.has(storeId)) violations.push(`Promotion ${promo.id}: storeId órfão (${storeId})`)
    }
  }

  for (const order of world.inboundOrders) {
    if (!supplierIds.has(order.supplierId)) violations.push(`InboundOrder ${order.id}: supplierId órfão`)
    if (!nodeIds.has(order.destinationNodeId)) violations.push(`InboundOrder ${order.id}: destinationNodeId órfão`)
    if (!skus.has(order.sku)) violations.push(`InboundOrder ${order.id}: sku órfão`)
    if (order.expectedUnits < 0 || order.confirmedUnits < 0) {
      violations.push(`InboundOrder ${order.id}: unidades negativas`)
    }
  }

  return violations
}
