# Formulas

Toda fórmula/KPI implementada precisa de: nome, definição, unidade,
premissas, casos de borda e referência de implementação (arquivo + `FORMULA_ID`).
Nenhuma entrada aqui até que o código exista e esteja testado.

## FORMULA_SAFETY_STOCK_V1

**Definição:** `safety_stock = z * demand_std_dev * sqrt(lead_time_days)`

**Unidade:** unidades de produto.

**Premissas:**
- Demanda durante o lead time segue aproximadamente uma distribuição normal.
- `z` representa o nível de serviço-alvo (quantis de uma normal padrão).
  Default adotado: `z = 1.65`, equivalente a ~95% de nível de serviço em
  proteção de cauda única. Configurável por chamada.

**Casos de borda:**
- `demand_std_dev <= 0` → retorna 0 (sem variabilidade, sem necessidade de
  estoque de segurança pela fórmula).
- `lead_time_days <= 0` → retorna 0 (protege contra `sqrt` de número
  negativo/indefinido).

**Implementação:** `src/domain/metrics/safetyStock.ts` ·
`src/domain/metrics/safetyStock.test.ts`

**Uso no M1:** insumo para gerar `InventoryPosition.safetyStock` de forma
realista na geração sintética (`src/data/generators`).

---

## FORMULA_ABC_CLASSIFICATION_V1

**Definição:** `annualized_sales_value = avg_daily_units * 365 * selling_price`,
classificação por contribuição cumulativa desse valor (não por % de
contagem de SKU), ordenando do maior para o menor valor anualizado.

**Unidade:** classe `A | B | C`.

**Premissas:**
- Limiar A: cumulativo de valor até `0.80` do total.
- Limiar B: cumulativo de valor até `0.95` do total.
- Classe C: o restante.
- Convenção de fronteira: o item cuja inclusão faz o cumulativo
  **ultrapassar** um limiar pertence à classe seguinte, não à classe que
  ele encerra. Ou seja, quando um único SKU concentra sozinho uma fatia
  de valor que cruza o limiar de 80%, ele cai em B, não em A. É uma
  convenção determinística e documentada, não um bug.

**Casos de borda:**
- Valor total da amostra = 0 (todos os itens com `avgDailyUnits` ou
  `sellingPrice` zerados) → todos os itens retornam classe `C`, sem
  divisão por zero.
- Um único SKU dominante que sozinho ultrapassa 80% ou 95% do valor total
  → ver convenção de fronteira acima (coberto por teste dedicado).

**Implementação:** `src/domain/metrics/abcClassification.ts` ·
`src/domain/metrics/abcClassification.test.ts`

**Uso no M1:** classificação é sempre calculada a partir da demanda e do
preço já gerados (nunca atribuída como parâmetro de geração), para não
inverter causa e efeito.
