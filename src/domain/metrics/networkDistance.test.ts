import { describe, expect, it } from 'vitest'
import { calculateNetworkDistance, estimateTransferLeadTimeHours, LEAD_TIME_BASE_HOURS } from './networkDistance'

describe('calculateNetworkDistance', () => {
  it('calcula distância euclidiana', () => {
    expect(calculateNetworkDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('distância de um ponto pra ele mesmo é zero', () => {
    expect(calculateNetworkDistance({ x: 10, y: 10 }, { x: 10, y: 10 })).toBe(0)
  })
})

describe('estimateTransferLeadTimeHours', () => {
  it('distância zero retorna só a base de despacho', () => {
    expect(estimateTransferLeadTimeHours(0)).toBe(LEAD_TIME_BASE_HOURS)
  })

  it('cresce linearmente com a distância', () => {
    const near = estimateTransferLeadTimeHours(100)
    const far = estimateTransferLeadTimeHours(1000)
    expect(far).toBeGreaterThan(near)
  })
})
