import { describe, expect, it } from 'vitest'
import { evaluateTransferFeasibility, type TransferFeasibilityInput } from './evaluateTransferFeasibility'

function baseInput(overrides: Partial<TransferFeasibilityInput> = {}): TransferFeasibilityInput {
  return {
    originalDonorSurplus: 100,
    remainingDonorSurplus: 100,
    roundedUnits: 24,
    leadTimeHours: 10,
    horizonHours: 72,
    netBenefit: 200,
    capacityLimit: null,
    donorAvailableAfterTransfer: 80,
    donorMinimumRequiredUnits: 30,
    isDuplicate: false,
    ...overrides,
  }
}

function codesOf(reasons: string[]): string[] {
  return reasons.map((r) => r.split(':')[0] ?? '')
}

describe('evaluateTransferFeasibility', () => {
  it('cenário totalmente viável: sem motivos de rejeição', () => {
    const result = evaluateTransferFeasibility(baseInput())
    expect(result.feasible).toBe(true)
    expect(result.rejectionReasons).toEqual([])
  })

  it('INSUFFICIENT_DONOR_STOCK: doador nunca teve excedente', () => {
    const result = evaluateTransferFeasibility(baseInput({ originalDonorSurplus: 0, remainingDonorSurplus: 0 }))
    expect(codesOf(result.rejectionReasons)).toContain('INSUFFICIENT_DONOR_STOCK')
    expect(result.feasible).toBe(false)
  })

  it('LOW_PRIORITY: doador tinha excedente mas já foi consumido por prioridade maior', () => {
    const result = evaluateTransferFeasibility(baseInput({ originalDonorSurplus: 100, remainingDonorSurplus: 0 }))
    expect(codesOf(result.rejectionReasons)).toContain('LOW_PRIORITY')
  })

  it('CASE_PACK_CONSTRAINT: unidades arredondadas para case pack ficam em zero', () => {
    const result = evaluateTransferFeasibility(baseInput({ roundedUnits: 0 }))
    expect(codesOf(result.rejectionReasons)).toContain('CASE_PACK_CONSTRAINT')
  })

  it('ARRIVES_TOO_LATE: lead time excede o horizonte', () => {
    const result = evaluateTransferFeasibility(baseInput({ leadTimeHours: 80, horizonHours: 72 }))
    expect(codesOf(result.rejectionReasons)).toContain('ARRIVES_TOO_LATE')
  })

  it('CAPACITY_EXCEEDED: unidades excedem o limite de throughput do CD', () => {
    const result = evaluateTransferFeasibility(baseInput({ capacityLimit: 10, roundedUnits: 24 }))
    expect(codesOf(result.rejectionReasons)).toContain('CAPACITY_EXCEEDED')
  })

  it('DONOR_COVERAGE_BREACH: disponível pós-transferência fica abaixo do mínimo protegido', () => {
    const result = evaluateTransferFeasibility(
      baseInput({ donorAvailableAfterTransfer: 10, donorMinimumRequiredUnits: 30 }),
    )
    expect(codesOf(result.rejectionReasons)).toContain('DONOR_COVERAGE_BREACH')
  })

  it('NEGATIVE_NET_BENEFIT: custo logístico supera a margem preservada', () => {
    const result = evaluateTransferFeasibility(baseInput({ netBenefit: -50 }))
    expect(codesOf(result.rejectionReasons)).toContain('NEGATIVE_NET_BENEFIT')
  })

  it('DUPLICATE_ACTION: já existe proposta idêntica', () => {
    const result = evaluateTransferFeasibility(baseInput({ isDuplicate: true }))
    expect(codesOf(result.rejectionReasons)).toContain('DUPLICATE_ACTION')
  })

  it('acumula múltiplos motivos quando mais de uma regra falha', () => {
    const result = evaluateTransferFeasibility(
      baseInput({ netBenefit: -10, leadTimeHours: 100, horizonHours: 72 }),
    )
    expect(codesOf(result.rejectionReasons)).toEqual(
      expect.arrayContaining(['ARRIVES_TOO_LATE', 'NEGATIVE_NET_BENEFIT']),
    )
    expect(result.rejectionReasons.length).toBeGreaterThanOrEqual(2)
  })
})
