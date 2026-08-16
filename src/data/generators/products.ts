import type { Category, Product, Supplier } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'
import { MARGIN_RANGE_BY_PROFILE } from './categories'

const CASE_PACKS = [1, 6, 12, 24]
const SHELF_LIFE_CATEGORY_IDS = new Set(['CAT-ALIMENTOS', 'CAT-BELEZA'])

export type ProductGenerationResult = {
  products: Product[]
  /** Peso de velocidade de venda por SKU, cauda longa. Uso exclusivo dos geradores, nunca exposto na UI. */
  demandWeightBySku: Map<string, number>
}

export function generateProducts(
  rng: Rng,
  categories: Category[],
  suppliers: Supplier[],
  skuCount: number,
  supplierSkuWeights: readonly number[],
): ProductGenerationResult {
  const products: Product[] = []
  const demandWeightBySku = new Map<string, number>()

  for (let index = 0; index < skuCount; index++) {
    const sku = `SKU-${String(index + 1).padStart(4, '0')}`
    const category = categories[index % categories.length]
    if (!category) {
      throw new Error('generateProducts: categories vazio')
    }
    const supplier = rng.weightedPick(suppliers, supplierSkuWeights)

    const [marginMin, marginMax] = MARGIN_RANGE_BY_PROFILE[category.marginProfile]
    const rawUnitCost = rng.float(4, 220)
    const marginPct = rng.float(marginMin, marginMax)
    const rawSellingPrice = rawUnitCost / (1 - marginPct)

    // Arredonda primeiro para centavos, depois deriva a margem dos valores já
    // arredondados — evita inconsistência entre unitMargin e sellingPrice-unitCost.
    const unitCost = Math.round(rawUnitCost * 100) / 100
    const sellingPrice = Math.round(rawSellingPrice * 100) / 100

    const product: Product = {
      sku,
      description: `${category.name} — item ${index + 1}`,
      categoryId: category.id,
      supplierId: supplier.id,
      unitCost,
      sellingPrice,
      unitMargin: Math.round((sellingPrice - unitCost) * 100) / 100,
      casePack: rng.pick(CASE_PACKS),
      ...(SHELF_LIFE_CATEGORY_IDS.has(category.id) ? { shelfLifeDays: rng.int(30, 240) } : {}),
    }

    products.push(product)
    // Cauda longa (aprox. exponencial): poucos SKUs concentram a maior parte do volume.
    demandWeightBySku.set(sku, Math.max(0.05, -Math.log(rng.next())))
  }

  return { products, demandWeightBySku }
}
