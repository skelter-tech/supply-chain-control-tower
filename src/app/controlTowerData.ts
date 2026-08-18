import { buildWorld, type World } from '../data/repositories/worldRepository'
import { runAgentChain, type AgentChainResult } from '../agents/runAgentChain'
import { runScenarioComparison } from '../simulation/scenarios/runScenarioComparison'
import { type SimulationResult } from '../simulation/engine/simulateHorizon'
import type { ExposureReport } from '../simulation/exposure/exposureRecord'
import type { TransferProposal } from '../domain/entities'
import { calculateMarginPreserved, calculateNetEconomicBenefit } from '../domain/metrics/scenarioComparison'

export const SIMULATION_HORIZON_HOURS = 72

export type ControlTowerData = {
  seed: string
  world: World
  exposure: ExposureReport
  doNothing: SimulationResult
  recommendedPlan: SimulationResult
  proposals: TransferProposal[]
  acceptedProposals: TransferProposal[]
  agentChain: AgentChainResult
  marginPreserved: number
  incrementalTransferCost: number
  netEconomicBenefit: number
}

/**
 * Orquestra o pipeline inteiro (M1 → M7) fora do React — testável sem
 * componente nenhum, chamado uma vez por seed (ver `getControlTowerData`
 * pro cache que evita recomputar a cada navegação entre telas).
 */
export function buildControlTowerData(seed: string): ControlTowerData {
  const world = buildWorld(seed)

  const { doNothing, exposure, proposals, acceptedProposals, recommendedPlan } = runScenarioComparison(
    world,
    SIMULATION_HORIZON_HOURS,
  )

  const agentChain = runAgentChain({ world, exposure, proposals })

  const marginPreserved = calculateMarginPreserved(doNothing.kpis.lostGrossMargin, recommendedPlan.kpis.lostGrossMargin)
  const incrementalTransferCost = acceptedProposals.reduce((sum, p) => sum + p.transportCost + p.handlingCost, 0)
  const netEconomicBenefit = calculateNetEconomicBenefit(marginPreserved, incrementalTransferCost)

  return {
    seed,
    world,
    exposure,
    doNothing,
    recommendedPlan,
    proposals,
    acceptedProposals,
    agentChain,
    marginPreserved: Math.round(marginPreserved * 100) / 100,
    incrementalTransferCost: Math.round(incrementalTransferCost * 100) / 100,
    netEconomicBenefit: Math.round(netEconomicBenefit * 100) / 100,
  }
}

const cache = new Map<string, ControlTowerData>()

/** Cacheia por seed — evita recomputar o pipeline inteiro a cada navegação entre telas da Control Tower. */
export function getControlTowerData(seed: string): ControlTowerData {
  const cached = cache.get(seed)
  if (cached) {
    return cached
  }
  const data = buildControlTowerData(seed)
  cache.set(seed, data)
  return data
}

export function clearControlTowerDataCache(): void {
  cache.clear()
}
