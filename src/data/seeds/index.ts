export const DEMO_SUPPLIER_DELAY_001 = 'DEMO_SUPPLIER_DELAY_001'

export const NETWORK_CONFIG = {
  distributionCenterCount: 2,
  storeCount: 30,
  supplierCount: 8,
  categoryCount: 6,
  skuCount: 360,
} as const

/** Data de referência fixa do cenário — nunca usar Date.now() na geração. */
export const SCENARIO_REFERENCE_DATE = '2025-03-03'
export const DISRUPTION_OCCURRED_AT = `${SCENARIO_REFERENCE_DATE}T08:42:00.000Z`
export const DISRUPTION_DELAY_HOURS = 72

/** Alfa Supply é sempre o primeiro fornecedor gerado. Ver src/data/generators/suppliers.ts. */
export const PRIMARY_DISRUPTED_SUPPLIER_ID = 'SUP-01'
