export type RejectionCode =
  | 'INSUFFICIENT_DONOR_STOCK'
  | 'DONOR_COVERAGE_BREACH'
  | 'NEGATIVE_NET_BENEFIT'
  | 'CAPACITY_EXCEEDED'
  | 'ARRIVES_TOO_LATE'
  | 'CASE_PACK_CONSTRAINT'
  | 'LOW_PRIORITY'
  | 'DUPLICATE_ACTION'

export type TransferProposal = {
  id: string
  sku: string
  sourceNodeId: string
  destinationNodeId: string
  units: number
  distanceEquivalent: number
  transportCost: number
  handlingCost: number
  expectedAvoidedLostSales: number
  expectedMarginPreserved: number
  sourcePostTransferCoverageHours: number
  destinationPostTransferCoverageHours: number
  feasible: boolean
  /** Cada motivo começa com o RejectionCode, ex.: "NEGATIVE_NET_BENEFIT: ...". */
  rejectionReasons: string[]
}
