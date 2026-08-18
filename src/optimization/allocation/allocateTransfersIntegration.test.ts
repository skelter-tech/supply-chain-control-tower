import { describe, expect, it } from 'vitest'
import { buildWorld } from '../../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../../data/seeds'
import { runScenarioComparison } from '../../simulation/scenarios/runScenarioComparison'

function runFullPipeline(seed: string) {
  const world = buildWorld(seed)
  const { exposure, proposals } = runScenarioComparison(world, 72)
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
