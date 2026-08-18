import type { InventoryPosition, TransferProposal } from '../../domain/entities'
import { estimateTransferLeadTimeHours } from '../../domain/metrics/networkDistance'
import type { SimulatedArrival } from '../inbound/inboundArrivals'

/**
 * Aplica as transferências ACEITAS ao estado inicial de inventário: o
 * doador perde as unidades imediatamente (comprometidas/despachadas na
 * hora 0). A chegada no destino é modelada como `extraArrivals`, não
 * como mudança de estado inicial — ela só se materializa quando o tempo
 * de viagem passa (ver `buildTransferArrivals`).
 */
export function applyAcceptedTransfersToInventory(
  basePositions: InventoryPosition[],
  acceptedProposals: TransferProposal[],
): InventoryPosition[] {
  const deductionByKey = new Map<string, number>()
  for (const proposal of acceptedProposals) {
    const key = `${proposal.sourceNodeId}::${proposal.sku}`
    deductionByKey.set(key, (deductionByKey.get(key) ?? 0) + proposal.units)
  }

  if (deductionByKey.size === 0) {
    return basePositions
  }

  return basePositions.map((position) => {
    const deduction = deductionByKey.get(`${position.nodeId}::${position.sku}`)
    if (!deduction) {
      return position
    }
    return { ...position, onHand: Math.max(0, position.onHand - deduction) }
  })
}

/** Converte propostas aceitas em chegadas simuladas, usando o mesmo modelo de lead time do M4. */
export function buildTransferArrivals(acceptedProposals: TransferProposal[]): SimulatedArrival[] {
  return acceptedProposals.map((proposal) => ({
    nodeId: proposal.destinationNodeId,
    sku: proposal.sku,
    units: proposal.units,
    arrivalHour: Math.round(estimateTransferLeadTimeHours(proposal.distanceEquivalent)),
  }))
}
