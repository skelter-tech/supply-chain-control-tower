export type Store = {
  id: string
  name: string
  regionId: string
  nodeType: 'STORE'
  capacityClass: 'S' | 'M' | 'L'
  x: number
  y: number
}
