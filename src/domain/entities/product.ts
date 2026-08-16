export type Product = {
  sku: string
  description: string
  categoryId: string
  supplierId: string
  unitCost: number
  sellingPrice: number
  unitMargin: number
  casePack: number
  shelfLifeDays?: number
}
