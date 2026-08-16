export type Category = {
  id: string
  name: string
  /** Faixa de margem unitária típica da categoria, usada só na geração sintética. */
  marginProfile: 'low' | 'medium' | 'high'
}
