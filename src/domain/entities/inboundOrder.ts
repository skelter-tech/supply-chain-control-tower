export type InboundOrderStatus = 'PLANNED' | 'CONFIRMED' | 'DELAYED' | 'PARTIAL' | 'CANCELLED'

export type InboundOrder = {
  id: string
  supplierId: string
  destinationNodeId: string
  sku: string
  expectedUnits: number
  confirmedUnits: number
  expectedAt: string
  status: InboundOrderStatus
}
