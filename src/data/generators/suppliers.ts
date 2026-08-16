import type { Supplier } from '../../domain/entities'
import type { Rng } from '../../simulation/random/seededRandom'

/**
 * Alfa Supply é sempre o primeiro (SUP-01) e sempre o fornecedor primário,
 * com uma fatia desproporcional do catálogo — é o fornecedor do cenário de
 * disrupção do MVP (docs/ARCHITECTURE.md, seção 3).
 */
export const SUPPLIER_NAMES = [
  'Alfa Supply',
  'Fornecedora Beta',
  'Fornecedora Gama',
  'Fornecedora Delta',
  'Fornecedora Épsilon',
  'Fornecedora Zeta',
  'Fornecedora Eta',
  'Fornecedora Theta',
] as const

/** Peso de alocação de SKU por fornecedor, na mesma ordem de SUPPLIER_NAMES. Alfa concentra a maior fatia. */
export const SUPPLIER_SKU_WEIGHTS = [6, 1, 1, 1, 1, 1, 1, 1] as const

export function generateSuppliers(rng: Rng, count: number): Supplier[] {
  return Array.from({ length: count }, (_, index) => {
    const name = SUPPLIER_NAMES[index] ?? `Fornecedora ${index + 1}`
    const isPrimary = index === 0
    return {
      id: `SUP-${String(index + 1).padStart(2, '0')}`,
      name,
      reliability: isPrimary ? rng.float(0.9, 0.97) : rng.float(0.75, 0.98),
      defaultLeadTimeHours: rng.int(24, 120),
    }
  })
}
