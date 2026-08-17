import { describe, expect, it } from 'vitest'
import type { DemandProfile, DistributionCenter, InventoryPosition } from '../../domain/entities'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import { runSupplyAgent } from './supplyAgent'

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

function record(sku: string): ExposureRecord {
  return {
    nodeId: 'STR-001',
    sku,
    abcClass: 'A',
    firstStockoutHour: 5,
    lostSalesUnits: 10,
    lostRevenue: 200,
    marginAtRisk: 100,
    hasActivePromotion: false,
    operationalRiskScore: 80,
  }
}

function demandProfile(nodeId: string, sku: string): DemandProfile {
  return { nodeId, sku, avgDailyDemand: 10, demandStdDev: 2, hourlyWeights, weekdayFactors }
}

function position(nodeId: string, sku: string, onHand: number, safetyStock = 5): InventoryPosition {
  return { nodeId, sku, onHand, reserved: 0, safetyStock, inboundConfirmed: 0 }
}

const distributionCenters: DistributionCenter[] = []

describe('runSupplyAgent', () => {
  it('separa SKUs com doador disponível dos sem nenhum doador', () => {
    const message = runSupplyAgent({
      exposureRecords: [record('SKU-COM-DOADOR'), record('SKU-SEM-DOADOR')],
      inventoryPositions: [
        position('STR-001', 'SKU-COM-DOADOR', 5),
        position('STR-002', 'SKU-COM-DOADOR', 300, 5), // excedente real
        position('STR-001', 'SKU-SEM-DOADOR', 5),
        position('STR-002', 'SKU-SEM-DOADOR', 5), // sem excedente em lugar nenhum
      ],
      demandProfiles: [
        demandProfile('STR-001', 'SKU-COM-DOADOR'),
        demandProfile('STR-002', 'SKU-COM-DOADOR'),
        demandProfile('STR-001', 'SKU-SEM-DOADOR'),
        demandProfile('STR-002', 'SKU-SEM-DOADOR'),
      ],
      distributionCenters,
      timestamp: '2025-03-03T08:44:00.000Z',
    })

    expect(message.payload.skusWithDonor).toBe(1)
    expect(message.payload.skusWithoutDonor).toEqual(['SKU-SEM-DOADOR'])
    expect(message.severity).toBe('WARNING')
  })

  it('severidade INFO quando todo SKU em risco tem algum doador', () => {
    const message = runSupplyAgent({
      exposureRecords: [record('SKU-0001')],
      inventoryPositions: [position('STR-001', 'SKU-0001', 5), position('STR-002', 'SKU-0001', 300, 5)],
      demandProfiles: [demandProfile('STR-001', 'SKU-0001'), demandProfile('STR-002', 'SKU-0001')],
      distributionCenters,
      timestamp: '2025-03-03T08:44:00.000Z',
    })
    expect(message.severity).toBe('INFO')
  })
})
