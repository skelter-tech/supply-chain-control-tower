import type { RejectionCode } from '../../domain/entities'

export type TransferFeasibilityInput = {
  /** Excedente que o doador tinha ANTES de qualquer alocação nesta rodada. */
  originalDonorSurplus: number
  /** Excedente que sobra DEPOIS de recipientes de maior prioridade já terem sido atendidos. */
  remainingDonorSurplus: number
  /** Unidades propostas já arredondadas para múltiplo de case pack. */
  roundedUnits: number
  leadTimeHours: number
  horizonHours: number
  netBenefit: number
  /** Capacidade de throughput do CD envolvido (origem ou destino), null se nenhum dos dois é CD. */
  capacityLimit: number | null
  donorAvailableAfterTransfer: number
  donorMinimumRequiredUnits: number
  isDuplicate: boolean
}

export type TransferFeasibilityResult = {
  feasible: boolean
  rejectionReasons: string[]
}

function reason(code: RejectionCode, text: string): string {
  return `${code}: ${text}`
}

/**
 * Centraliza os 8 RejectionCode da espec (docs/ARCHITECTURE.md, seção 26).
 * Uma proposta pode acumular mais de um motivo — reportamos todos, não só
 * o primeiro, para manter a auditoria completa.
 */
export function evaluateTransferFeasibility(input: TransferFeasibilityInput): TransferFeasibilityResult {
  const reasons: string[] = []

  if (input.originalDonorSurplus <= 0) {
    reasons.push(reason('INSUFFICIENT_DONOR_STOCK', 'doador nunca teve excedente disponível para este SKU'))
  } else if (input.remainingDonorSurplus <= 0) {
    reasons.push(
      reason('LOW_PRIORITY', 'excedente do doador já foi totalmente alocado para recipientes de maior prioridade'),
    )
  } else if (input.roundedUnits <= 0) {
    reasons.push(reason('CASE_PACK_CONSTRAINT', 'excedente disponível é menor que um case pack do SKU'))
  }

  if (input.leadTimeHours >= input.horizonHours) {
    reasons.push(reason('ARRIVES_TOO_LATE', 'tempo de viagem estimado excede o horizonte de simulação'))
  }

  if (input.capacityLimit !== null && input.roundedUnits > input.capacityLimit) {
    reasons.push(reason('CAPACITY_EXCEEDED', 'unidades excedem a capacidade de throughput do CD envolvido'))
  }

  if (input.donorAvailableAfterTransfer < input.donorMinimumRequiredUnits) {
    reasons.push(reason('DONOR_COVERAGE_BREACH', 'transferência quebraria a cobertura mínima protegida do doador'))
  }

  if (input.netBenefit < 0) {
    reasons.push(reason('NEGATIVE_NET_BENEFIT', 'custo logístico supera a margem preservada estimada'))
  }

  if (input.isDuplicate) {
    reasons.push(reason('DUPLICATE_ACTION', 'já existe uma proposta idêntica (mesma origem, destino e SKU)'))
  }

  return { feasible: reasons.length === 0, rejectionReasons: reasons }
}
