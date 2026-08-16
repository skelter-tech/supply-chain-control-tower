export type InventoryPosition = {
  nodeId: string
  sku: string
  onHand: number
  reserved: number
  safetyStock: number
  inboundConfirmed: number
  inboundExpectedAt?: string
}
