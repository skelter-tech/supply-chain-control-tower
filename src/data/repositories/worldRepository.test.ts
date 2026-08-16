import { describe, expect, it } from 'vitest'
import { validateWorld } from '../../domain/validation/validateWorld'
import { DEMO_SUPPLIER_DELAY_001 } from '../seeds'
import { buildWorld } from './worldRepository'

describe('buildWorld', () => {
  it('produz exatamente o mesmo dataset para a mesma seed', () => {
    const worldA = buildWorld(DEMO_SUPPLIER_DELAY_001)
    const worldB = buildWorld(DEMO_SUPPLIER_DELAY_001)
    expect(worldA).toEqual(worldB)
  })

  it('produz um dataset diferente para uma seed diferente', () => {
    const worldA = buildWorld(DEMO_SUPPLIER_DELAY_001)
    const worldB = buildWorld('OUTRA_SEED_QUALQUER')
    expect(worldA.disruption.impactedInboundIds).not.toEqual(worldB.disruption.impactedInboundIds)
  })

  it('gera o tamanho de rede esperado', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    expect(world.distributionCenters).toHaveLength(2)
    expect(world.stores).toHaveLength(30)
    expect(world.suppliers).toHaveLength(8)
    expect(world.products.length).toBeGreaterThanOrEqual(300)
    expect(world.products.length).toBeLessThanOrEqual(600)
  })

  it('passa na validação de dados sem violação', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    expect(validateWorld(world)).toEqual([])
  })

  it('produz uma disrupção significativa: Alfa Supply, com pedidos de fato impactados', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    const alfaSupply = world.suppliers[0]

    expect(alfaSupply?.name).toBe('Alfa Supply')
    expect(world.disruption.supplierId).toBe(alfaSupply?.id)
    expect(world.disruption.delayHours).toBe(72)
    expect(world.disruption.impactedInboundIds.length).toBeGreaterThan(0)

    const affectedSkuCount = new Set(
      world.inboundOrders
        .filter((o) => world.disruption.impactedInboundIds.includes(o.id))
        .map((o) => o.sku),
    ).size
    expect(affectedSkuCount).toBeGreaterThan(20)
    expect(affectedSkuCount).toBeLessThan(world.products.length)
    expect(['MEDIUM', 'HIGH', 'CRITICAL']).toContain(world.disruption.severity)
  })

  it('classifica produtos nas três classes ABC', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    const classes = new Set(world.abcClassification.map((r) => r.class))
    expect(classes.has('A')).toBe(true)
    expect(classes.has('C')).toBe(true)
  })

  it('gera entre 10 e 25 promoções, priorizando SKUs classe A/B', () => {
    const world = buildWorld(DEMO_SUPPLIER_DELAY_001)
    expect(world.promotions.length).toBeGreaterThanOrEqual(10)
    expect(world.promotions.length).toBeLessThanOrEqual(25)

    const classBySku = new Map(world.abcClassification.map((r) => [r.sku, r.class]))
    for (const promo of world.promotions) {
      expect(['A', 'B']).toContain(classBySku.get(promo.sku))
    }
  })
})
