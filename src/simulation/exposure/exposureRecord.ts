import type { AbcClass } from '../../domain/metrics/abcClassification'

export type ExposureRecord = {
  nodeId: string
  sku: string
  abcClass: AbcClass
  firstStockoutHour: number
  lostSalesUnits: number
  lostRevenue: number
  marginAtRisk: number
  hasActivePromotion: boolean
  operationalRiskScore: number
}

export type ExposureSummary = {
  impactedSkuCount: number
  impactedStoreCount: number
  campaignSensitiveSkuCount: number
  totalMarginAtRisk: number
  earliestStockoutHour: number | null
}

export type ExposureReport = {
  records: ExposureRecord[]
  summary: ExposureSummary
}
