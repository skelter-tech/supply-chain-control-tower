import { describe, expect, it } from 'vitest'
import { buildWorld } from '../data/repositories/worldRepository'
import { DEMO_SUPPLIER_DELAY_001 } from '../data/seeds'
import { allocateTransfers } from '../optimization/allocation/allocateTransfers'
import { generateDemandRealization } from '../simulation/demand/demandRealization'
import { simulateHorizon } from '../simulation/engine/simulateHorizon'
import { buildExposureReport } from '../simulation/exposure/buildExposureReport'
import { runAgentChain } from './runAgentChain'

const HORIZON_HOURS = 72

function runFullChain(seed: string) {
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
  const chain = runAgentChain({ world, exposure, proposals })
  return { world, exposure, proposals, chain }
}

describe('cadeia completa de agentes (M5) sobre o mundo real do MVP', () => {
  it('Sentinel detecta exatamente a disrupção gerada em M1', () => {
    const { world, chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(chain.sentinel.payload.impactedSkus.length).toBeGreaterThan(0)
    expect(chain.sentinel.evidenceIds).toContain(world.disruption.id)
  })

  it('Demand espelha exatamente o resumo do ExposureReport (M3)', () => {
    const { exposure, chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(chain.demand.payload.impactedSkuCount).toBe(exposure.summary.impactedSkuCount)
    expect(chain.demand.payload.totalMarginAtRisk).toBeCloseTo(exposure.summary.totalMarginAtRisk, 1)
  })

  it('Logistics relata exatamente as propostas que allocateTransfers (M4) gerou', () => {
    const { proposals, chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(chain.logistics.payload.proposedCount).toBe(proposals.length)
    expect(chain.logistics.payload.proposals).toEqual(proposals)
  })

  it('Finance só rejeita por NEGATIVE_NET_BENEFIT, nunca por outro motivo', () => {
    const { chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    for (const rejected of chain.finance.payload.rejectedProposals) {
      expect(rejected.rejectionReasons.some((r) => r.startsWith('NEGATIVE_NET_BENEFIT'))).toBe(true)
    }
  })

  it('Orchestrator aceito+rejeitado soma o total de propostas de Logistics', () => {
    const { chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    const total = chain.orchestrator.payload.acceptedActions.length + chain.orchestrator.payload.rejectedActions.length
    expect(total).toBe(chain.logistics.payload.proposedCount)
  })

  it('Audit reconcilia os números do Orchestrator de forma independente e aprova', () => {
    const { chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(chain.audit.payload.violations).toEqual([])
    expect(chain.audit.payload.verified).toBe(true)
  })

  it('a cadeia inteira é reprodutível: mesma seed produz exatamente as mesmas 8 mensagens', () => {
    const runA = runFullChain(DEMO_SUPPLIER_DELAY_001)
    const runB = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(runA.chain.messages).toEqual(runB.chain.messages)
  })

  it('nenhuma mensagem tem número fora de faixa sã (NaN, Infinity onde não devia)', () => {
    const { chain } = runFullChain(DEMO_SUPPLIER_DELAY_001)
    expect(Number.isFinite(chain.orchestrator.payload.expectedMarginPreserved)).toBe(true)
    expect(Number.isFinite(chain.finance.payload.totalExpectedMarginPreserved)).toBe(true)
    expect(Number.isNaN(chain.demand.payload.totalMarginAtRisk)).toBe(false)
  })
})
