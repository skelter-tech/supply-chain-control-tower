import type { Category } from '../../domain/entities'

export const CATEGORIES: Category[] = [
  { id: 'CAT-ELETRO', name: 'Eletrônicos', marginProfile: 'low' },
  { id: 'CAT-CASA', name: 'Casa & Decoração', marginProfile: 'medium' },
  { id: 'CAT-VESTUARIO', name: 'Vestuário', marginProfile: 'high' },
  { id: 'CAT-ALIMENTOS', name: 'Alimentos & Bebidas', marginProfile: 'low' },
  { id: 'CAT-BELEZA', name: 'Beleza & Cuidados Pessoais', marginProfile: 'high' },
  { id: 'CAT-BRINQUEDOS', name: 'Brinquedos & Lazer', marginProfile: 'medium' },
]

export const MARGIN_RANGE_BY_PROFILE: Record<Category['marginProfile'], readonly [number, number]> = {
  low: [0.12, 0.22],
  medium: [0.25, 0.38],
  high: [0.4, 0.58],
}
