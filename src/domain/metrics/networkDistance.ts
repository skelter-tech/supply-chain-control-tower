/**
 * FORMULA_NETWORK_DISTANCE_V1 — distância euclidiana entre nós no plano
 * sintético (x,y). Não é geografia real, é a "distância equivalente" da
 * espec (docs/ARCHITECTURE.md, seção 12) — nenhuma API de mapa envolvida.
 */
export type NetworkPoint = { x: number; y: number }

export function calculateNetworkDistance(a: NetworkPoint, b: NetworkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/**
 * FORMULA_TRANSFER_LEAD_TIME_V1 — tempo de viagem estimado a partir da
 * distância equivalente. ASSUMPTION: base fixa de carregamento/despacho +
 * fator linear por unidade de distância. Constantes documentadas em
 * docs/FORMULAS.md.
 */
export const LEAD_TIME_BASE_HOURS = 4
export const LEAD_TIME_HOURS_PER_DISTANCE_UNIT = 0.05

export function estimateTransferLeadTimeHours(distance: number): number {
  return LEAD_TIME_BASE_HOURS + Math.max(0, distance) * LEAD_TIME_HOURS_PER_DISTANCE_UNIT
}
