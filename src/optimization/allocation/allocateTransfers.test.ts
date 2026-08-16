import { describe, expect, it } from 'vitest'
import type { DemandProfile, DistributionCenter, InventoryPosition, Product, Store } from '../../domain/entities'
import type { ExposureRecord } from '../../simulation/exposure/exposureRecord'
import { allocateTransfers } from './allocateTransfers'

const hourlyWeights = Array.from({ length: 24 }, () => 1 / 24)
const weekdayFactors = [1, 1, 1, 1, 1, 1, 1]

const product: Product = {
  sku: 'SKU-0001',
  description: 'Produto de teste',
  categoryId: 'CAT-TEST',
  supplierId: 'SUP-01',
  unitCost: 10,
  sellingPrice: 30,
  unitMargin: 20,
  casePack: 1,
}

function store(id: string, x: number, y: number): Store {
  return { id, name: id, regionId: 'REG-1', nodeType: 'STORE', capacityClass: 'M', x, y }
}

function exposureRecord(overrides: Partial<ExposureRecord> = {}): ExposureRecord {
  return {
    nodeId: 'STR-RECIPIENT',
    sku: 'SKU-0001',
    abcClass: 'A',
    firstStockoutHour: 10,
    lostSalesUnits: 20,
    lostRevenue: 600,
    marginAtRisk: 400,
    hasActivePromotion: false,
    operationalRiskScore: 80,
    ...overrides,
  }
}

function demandProfile(nodeId: string, avgDailyDemand = 10): DemandProfile {
  return { nodeId, sku: 'SKU-0001', avgDailyDemand, demandStdDev: 2, hourlyWeights, weekdayFactors }
}

function position(nodeId: string, onHand: number, safetyStock = 5, reserved = 0): InventoryPosition {
  return { nodeId, sku: 'SKU-0001', onHand, reserved, safetyStock, inboundConfirmed: 0 }
}

const distributionCenters: DistributionCenter[] = []

describe('allocateTransfers', () => {
  it('propõe uma transferência viável de um doador com excedente real', () => {
    const proposals = allocateTransfers({
      exposureRecords: [exposureRecord()],
      products: [product],
      stores: [store('STR-RECIPIENT', 0, 0), store('STR-DONOR', 10, 0)],
      distributionCenters,
      inventoryPositions: [position('STR-RECIPIENT', 5), position('STR-DONOR', 300, 5)],
      demandProfiles: [demandProfile('STR-RECIPIENT'), demandProfile('STR-DONOR')],
      horizonHours: 72,
    })

    expect(proposals).toHaveLength(1)
    expect(proposals[0]?.feasible).toBe(true)
    expect(proposals[0]?.sourceNodeId).toBe('STR-DONOR')
    expect(proposals[0]?.destinationNodeId).toBe('STR-RECIPIENT')
    expect(proposals[0]?.units).toBeGreaterThan(0)
  })

  it('não propõe nada quando não existe nenhum candidato doador para o SKU', () => {
    const proposals = allocateTransfers({
      exposureRecords: [exposureRecord()],
      products: [product],
      stores: [store('STR-RECIPIENT', 0, 0)],
      distributionCenters,
      inventoryPositions: [position('STR-RECIPIENT', 5)],
      demandProfiles: [demandProfile('STR-RECIPIENT')],
      horizonHours: 72,
    })
    expect(proposals).toHaveLength(0)
  })

  it('LOW_PRIORITY: dois recipientes competem por um doador com excedente limitado', () => {
    const proposals = allocateTransfers({
      exposureRecords: [
        exposureRecord({ nodeId: 'STR-A', operationalRiskScore: 90, lostSalesUnits: 100 }),
        exposureRecord({ nodeId: 'STR-B', operationalRiskScore: 50, lostSalesUnits: 100 }),
      ],
      products: [product],
      // STR-DONOR fica bem perto de STR-B e longe de STR-A; STR-A fica longe
      // de STR-B. Isso garante que, mesmo STR-A/STR-B também carregando uma
      // posição de estoque própria (por serem recipientes), nenhum dos dois
      // vira candidato a doador mais "atraente" que STR-DONOR pra distância.
      stores: [store('STR-A', 0, 0), store('STR-B', 0, 100), store('STR-DONOR', 0, 99)],
      distributionCenters,
      inventoryPositions: [
        position('STR-A', 5),
        position('STR-B', 5),
        position('STR-DONOR', 105, 5), // excedente = 95, suficiente só pra 1 dos 2 recipientes
      ],
      demandProfiles: [demandProfile('STR-A'), demandProfile('STR-B'), demandProfile('STR-DONOR')],
      horizonHours: 72,
    })

    const proposalA = proposals.find((p) => p.destinationNodeId === 'STR-A')
    const proposalB = proposals.find((p) => p.destinationNodeId === 'STR-B')
    expect(proposalA?.feasible).toBe(true)
    expect(proposalB?.feasible).toBe(false)
    expect(proposalB?.rejectionReasons.some((r) => r.startsWith('LOW_PRIORITY'))).toBe(true)
  })

  it('ARRIVES_TOO_LATE: doador longe demais para o horizonte', () => {
    const proposals = allocateTransfers({
      exposureRecords: [exposureRecord()],
      products: [product],
      stores: [store('STR-RECIPIENT', 0, 0), store('STR-DONOR', 100_000, 0)],
      distributionCenters,
      inventoryPositions: [position('STR-RECIPIENT', 5), position('STR-DONOR', 300, 5)],
      demandProfiles: [demandProfile('STR-RECIPIENT'), demandProfile('STR-DONOR')],
      horizonHours: 72,
    })
    expect(proposals[0]?.feasible).toBe(false)
    expect(proposals[0]?.rejectionReasons.some((r) => r.startsWith('ARRIVES_TOO_LATE'))).toBe(true)
  })

  it('CASE_PACK_CONSTRAINT: excedente menor que um case pack', () => {
    const bigPackProduct: Product = { ...product, casePack: 50 }
    const proposals = allocateTransfers({
      exposureRecords: [exposureRecord({ lostSalesUnits: 10 })],
      products: [bigPackProduct],
      stores: [store('STR-RECIPIENT', 0, 0), store('STR-DONOR', 10, 0)],
      distributionCenters,
      // excedente do doador: 20 - max(5, 10) = 10, menor que o casePack de 50
      inventoryPositions: [position('STR-RECIPIENT', 5), position('STR-DONOR', 20, 5)],
      demandProfiles: [demandProfile('STR-RECIPIENT'), demandProfile('STR-DONOR')],
      horizonHours: 72,
    })
    expect(proposals[0]?.feasible).toBe(false)
    expect(proposals[0]?.rejectionReasons.some((r) => r.startsWith('CASE_PACK_CONSTRAINT'))).toBe(true)
  })

  it('escolhe o doador de maior benefício líquido entre múltiplos candidatos viáveis', () => {
    const proposals = allocateTransfers({
      exposureRecords: [exposureRecord({ lostSalesUnits: 10 })],
      products: [product],
      stores: [store('STR-RECIPIENT', 0, 0), store('STR-NEAR', 1, 0), store('STR-FAR', 500, 0)],
      distributionCenters,
      inventoryPositions: [position('STR-RECIPIENT', 5), position('STR-NEAR', 100, 5), position('STR-FAR', 100, 5)],
      demandProfiles: [demandProfile('STR-RECIPIENT'), demandProfile('STR-NEAR'), demandProfile('STR-FAR')],
      horizonHours: 72,
    })
    expect(proposals[0]?.sourceNodeId).toBe('STR-NEAR') // mais perto = menor custo de transporte = maior benefício líquido
  })
})
