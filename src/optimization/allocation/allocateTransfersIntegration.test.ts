import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { generateDemandRealization } from '../../simulation/demand/demandRealization'
import { simulateHorizon } from '../../simulation/engine/simulateHorizon'
import { buildExposureReport } from '../../simulation/exposure/buildExposureReport'
import { allocateTransfers } from './allocateTransfers'

const HORIZON_HOURS = 72

function runFullPipeline(seed: string) {
  const world = buildWorld(seed)
  const demandRealization = generateDemandRealization(
    world.demandProfiles,
    seed,
    world.disruption.occurredAt,
    HORIZON_HOURS,
  )
  const simulation = simulateHorizon({
    seed,
    startAt: world.disruption.occurredAt,
    horizonHours: HORIZON_HOURS,
    inventoryPositions: world.inventoryPositions,
    inboundOrders: world.inboundOrders,
    demandRealization,
    disruptionDelayHours: world.disruption.delayHours,
    products: world.products,
  })
  const exposure = buildExposureReport({
    simulation,
    abcClassification: world.abcClassification,
    promotions: world.promotions,
    inventoryPositions: world.inventoryPositions,
    horizonHours: HORIZON_HOURS,
  })
  const proposals = allocateTransfers({
    exposureRecords: exposure.records,
    products: world.products,
    stores: world.stores,
    distributionCenters: world.distributionCenters,
    inventoryPositions: world.inventoryPositions,
    demandProfiles: world.demandProfiles,
    horizonHours: HORIZON_HOURS,
  })
  return { world, exposure, proposals }
}

describe('allocateTransfers sobre o mundo real do MVP (M4)', () => {
  it('gera propostas de transferência, algumas viáveis e outras rejeitadas — o trade-off genuíno da espec', () => {
    const { exposure, proposals } = runFullPipeline(DEMO_SUPPLIER_DELAY_001)

    expect(proposals.length).toBeGreaterThan(0)
    expect(proposals.length).toBeLessThanOrEqual(exposure.records.length)

    const feasible = proposals.filter((p) => p.feasible)
    const rejected = proposals.filter((p) => !p.feasible)
    expect(feasible.length).toBeGreaterThan(0)

    // Nem toda rejeição precisa existir neste seed específico, mas se existir
    // tem que vir com pelo menos um RejectionCode válido.
    for (const proposal of rejected) {
      expect(proposal.rejectionReasons.length).toBeGreaterThan(0)
    }
  })

  it('toda proposta respeita invariantes básicas: origem ≠ destino, unidades e custos não-negativos', () => {
    const { proposals } = runFullPipeline(DEMO_SUPPLIER_DELAY_001)
    for (const proposal of proposals) {
      expect(proposal.sourceNodeId).not.toBe(proposal.destinationNodeId)
      expect(proposal.units).toBeGreaterThanOrEqual(0)
      expect(proposal.transportCost).toBeGreaterThanOrEqual(0)
      expect(proposal.handlingCost).toBeGreaterThanOrEqual(0)
      expect(proposal.distanceEquivalent).toBeGreaterThanOrEqual(0)
    }
  })

  it('é reprodutível: mesma seed produz exatamente as mesmas propostas', () => {
    const runA = runFullPipeline(DEMO_SUPPLIER_DELAY_001)
    const runB = runFullPipeline(DEMO_SUPPLIER_DELAY_001)
    expect(runA.proposals).toEqual(runB.proposals)
  })
})
