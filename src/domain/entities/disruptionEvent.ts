export type DisruptionSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export type DisruptionEvent = {
  id: string
  eventType: 'SUPPLIER_DELAY'
  occurredAt: string
  supplierId: string
  delayHours: number
  impactedInboundIds: string[]
  severity: DisruptionSeverity
}
