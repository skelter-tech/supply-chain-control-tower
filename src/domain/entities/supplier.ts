export type Supplier = {
  id: string
  name: string
  /** 0 a 1: probabilidade histórica de entregar no prazo/quantidade acordados. */
  reliability: number
  defaultLeadTimeHours: number
}
