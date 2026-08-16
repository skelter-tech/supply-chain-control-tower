import type {
  Category,
  DemandProfile,
  DisruptionEvent,
  DistributionCenter,
  InboundOrder,
  InventoryPosition,
  Product,
  Promotion,
  Region,
  Store,
  Supplier,
} from '../../domain/entities'
import { classifyAbc, type AbcClassificationResult } from '../../domain/metrics/abcClassification'
import { validateWorld } from '../../domain/validation/validateWorld'
import { createRng } from '../../simulation/random/seededRandom'
import { CATEGORIES } from '../generators/categories'
import { generateSupplierDelayDisruption } from '../generators/disruption'
import { applyPromotionsToDemand, generatePromotions } from '../generators/promotions'
import { generateDemandProfiles } from '../generators/demand'
import { generateInboundOrders } from '../generators/inbound'
import { generateInventoryPositions } from '../generators/inventory'
import { generateDistributionCenters, generateStores } from '../generators/network'
import { generateProducts } from '../generators/products'
import { REGIONS } from '../generators/regions'
import { generateSuppliers, SUPPLIER_SKU_WEIGHTS } from '../generators/suppliers'
import {
  DISRUPTION_DELAY_HOURS,
  DISRUPTION_OCCURRED_AT,
  NETWORK_CONFIG,
  PRIMARY_DISRUPTED_SUPPLIER_ID,
  SCENARIO_REFERENCE_DATE,
} from '../seeds'

export type World = {
  seed: string
  regions: Region[]
  categories: Category[]
  distributionCenters: DistributionCenter[]
  stores: Store[]
  suppliers: Supplier[]
  products: Product[]
  demandProfiles: DemandProfile[]
  abcClassification: AbcClassificationResult[]
  promotions: Promotion[]
  inventoryPositions: InventoryPosition[]
  inboundOrders: InboundOrder[]
  disruption: DisruptionEvent
}

function aggregateAvgDailyUnitsBySku(demandProfiles: DemandProfile[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const profile of demandProfiles) {
    totals.set(profile.sku, (totals.get(profile.sku) ?? 0) + profile.avgDailyDemand)
  }
  return totals
}

export function buildWorld(seed: string): World {
  const rng = createRng(seed)

  const distributionCenters = generateDistributionCenters(rng, NETWORK_CONFIG.distributionCenterCount)
  const stores = generateStores(rng, NETWORK_CONFIG.storeCount)
  const suppliers = generateSuppliers(rng, NETWORK_CONFIG.supplierCount)
  const suppliersById = new Map(suppliers.map((s) => [s.id, s] as const))

  const { products, demandWeightBySku } = generateProducts(
    rng,
    CATEGORIES,
    suppliers,
    NETWORK_CONFIG.skuCount,
    SUPPLIER_SKU_WEIGHTS,
  )

  const baseDemandProfiles = generateDemandProfiles(rng, stores, products, demandWeightBySku)

  const avgDailyUnitsBySku = aggregateAvgDailyUnitsBySku(baseDemandProfiles)
  const sellingPriceBySku = new Map(products.map((p) => [p.sku, p.sellingPrice] as const))
  const abcClassification = classifyAbc(
    products.map((p) => ({
      sku: p.sku,
      avgDailyUnits: avgDailyUnitsBySku.get(p.sku) ?? 0,
      sellingPrice: sellingPriceBySku.get(p.sku) ?? 0,
    })),
  )

  const promotions = generatePromotions(rng, stores, abcClassification, SCENARIO_REFERENCE_DATE)
  const demandProfiles = applyPromotionsToDemand(baseDemandProfiles, promotions)

  const inboundOrdersBeforeDisruption = generateInboundOrders(
    rng,
    distributionCenters,
    products,
    suppliersById,
    SCENARIO_REFERENCE_DATE,
  )

  const inventoryPositions = generateInventoryPositions(
    rng,
    stores,
    distributionCenters,
    products,
    demandProfiles,
    suppliersById,
    inboundOrdersBeforeDisruption,
  )

  const { event: disruption, inboundOrders } = generateSupplierDelayDisruption(
    rng,
    inboundOrdersBeforeDisruption,
    PRIMARY_DISRUPTED_SUPPLIER_ID,
    DISRUPTION_OCCURRED_AT,
    DISRUPTION_DELAY_HOURS,
  )

  const world: World = {
    seed,
    regions: REGIONS,
    categories: CATEGORIES,
    distributionCenters,
    stores,
    suppliers,
    products,
    demandProfiles,
    abcClassification,
    promotions,
    inventoryPositions,
    inboundOrders,
    disruption,
  }

  const violations = validateWorld(world)
  if (violations.length > 0) {
    throw new Error(`Mundo sintético inválido para seed "${seed}":\n${violations.join('\n')}`)
  }

  return world
}
