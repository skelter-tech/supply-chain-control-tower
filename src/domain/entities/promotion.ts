export type Promotion = {
  id: string
  sku: string
  storeIds: string[]
  startsAt: string
  endsAt: string
  expectedDemandMultiplier: number
}
