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

---

## FORMULA_LOST_SALES_V1

**Definição:** `lost_sales_units = max(0, demand_units - available_inventory)`,
calculado a cada bucket horário. `available_inventory` já é
`on_hand - reserved` (não negativo).

**Unidade:** unidades de produto, por hora, somável.

**Casos de borda:** `available_inventory` negativo é tratado como zero
antes da subtração.

**Implementação:** `src/domain/metrics/lostSales.ts`

---

## FORMULA_LOST_REVENUE_V1 / FORMULA_LOST_MARGIN_V1

**Definição:** `lost_revenue = lost_sales_units * selling_price` ·
`lost_gross_margin = lost_sales_units * unit_margin`.

**Casos de borda:** `lost_sales_units` negativo é tratado como zero (não
deveria ocorrer, mas a função protege mesmo assim).

**Implementação:** `src/domain/metrics/lostSales.ts`

---

## FORMULA_FILL_RATE_V1

**Definição:** `fill_rate = fulfilled_demand_units / total_demand_units`

**Casos de borda:** `total_demand_units <= 0` → retorna `1` (sem demanda,
sem demanda não atendida — ASSUMPTION documentada, não indefinido).

**Implementação:** `src/domain/metrics/fillRate.ts`

---

## FORMULA_OPERATIONAL_RISK_SCORE_V1

**Definição:** score explicável de 0 a 100, combinação ponderada de 6
fatores normalizados em [0,1]. **Não é uma probabilidade estatística.**

| Fator | Peso | Normalização |
|---|---:|---|
| Urgência (proximidade da ruptura) | 0.30 | `1 - firstStockoutHour / horizonHours` |
| Classe ABC | 0.20 | A=1.0, B=0.6, C=0.3 |
| Exposição a promoção ativa | 0.15 | 1 se há promoção na loja+SKU, senão 0 |
| Margem em risco | 0.20 | `margem / (margem + 500)` (satura suave) |
| Nº de lojas afetadas pelo mesmo SKU | 0.10 | `min(1, lojas_afetadas / 5)` |
| Falta de substituto na rede | 0.05 | `1 - min(1, excedente_outros_nós / 200)` |

**Premissas (ASSUMPTION):** as constantes de referência (500 para margem,
200 unidades para excedente, 5 lojas) saturam cada fator perto de 1 e
foram escolhidas para produzir scores plausíveis no dataset sintético do
MVP — não vêm de nenhuma fonte externa. `excedente_outros_nós` é a soma de
`max(0, onHand - reserved - safetyStock)` em todos os nós da rede **exceto**
a própria loja em risco.

**Casos de borda:** score sempre arredondado para inteiro em [0,100]. Cada
fator é individualmente clampado em [0,1] antes de ponderar.

**Implementação:** `src/domain/metrics/operationalRiskScore.ts`

**Uso no M3:** só é calculado para combinações loja-SKU que já romperam na
simulação "Do Nothing" (`lostSalesUnits > 0`) — não é uma previsão
independente, é a leitura estruturada do resultado da simulação.

---

## FORMULA_DONOR_SURPLUS_V1

**Definição:**
```
donor_minimum_units = max(safety_stock, minimum_coverage_hours * avg_hourly_demand)
donor_surplus = max(0, available_inventory - donor_minimum_units)
```

**Premissas:** `minimum_coverage_hours = 24` (seção 12 da espec, valor de
exemplo adotado como default). `avg_hourly_demand` de um CD usa a demanda
agregada de toda a rede pra aquele SKU (`aggregateDemandBySku`), já que um
CD não vende direto ao consumidor — representa a velocidade com que o
buffer do CD seria consumido se tivesse que repor a rede inteira.

**Casos de borda:** nunca negativo. Demanda zero → cobertura mínima em
unidades é zero, só o safety stock protege.

**Implementação:** `src/optimization/constraints/donorSurplus.ts`

---

## FORMULA_COVERAGE_HOURS_V1

**Definição:** `coverage_hours = (available_units / avg_daily_demand) * 24`

**Casos de borda:** `avg_daily_demand <= 0` → retorna `Infinity` (cobertura
"indefinidamente alta", não é erro).

**Implementação:** `src/optimization/constraints/donorSurplus.ts`

---

## FORMULA_NETWORK_DISTANCE_V1 / FORMULA_TRANSFER_LEAD_TIME_V1

**Definição:** distância euclidiana entre as coordenadas sintéticas (x,y)
dos nós. `lead_time_hours = 4 + distancia * 0.05` (base de despacho fixa +
fator linear).

**Premissas (ASSUMPTION):** coordenadas são um plano abstrato, não
geografia real — nenhuma API de mapa envolvida (regra de custo zero).
Constantes calibradas pra que a maior distância possível na rede sintética
ainda caiba, na maioria dos casos, dentro do horizonte de 72h.

**Implementação:** `src/domain/metrics/networkDistance.ts`

---

## FORMULA_TRANSFER_COST_V1

**Definição:**
```
transport_cost = fixed_dispatch_cost + distance * distance_cost_per_unit
handling_cost = units * unit_handling_cost
```

**Premissas (ASSUMPTION):** `fixed_dispatch_cost = R$ 80`,
`distance_cost_per_unit = R$ 0.2`, `unit_handling_cost = R$ 0.6`. Valores
fictícios calibrados pra criar trade-off genuíno entre distância e margem
preservada no dataset sintético — não vêm de nenhuma fonte de custo real.

**Implementação:** `src/domain/metrics/transferCost.ts`

---

## FORMULA_NET_TRANSFER_BENEFIT_V1

**Definição:**
```
net_transfer_benefit = expected_margin_preserved - transport_cost - handling_cost - estimated_source_risk_cost
```

**Premissas (ASSUMPTION):** `estimated_source_risk_cost = 0` no MVP — a
proteção de cobertura do doador (`FORMULA_DONOR_SURPLUS_V1`) já impede
estruturalmente que o doador fique exposto, então o risco residual do
doador não é modelado nesta versão. Documentado como simplificação
consciente, não como lacuna escondida.

**Implementação:** `src/domain/metrics/transferBenefit.ts`

**Uso no M4:** uma transferência com benefício líquido negativo é
rejeitada com `NEGATIVE_NET_BENEFIT`, salvo constraint estratégica de
serviço que a sobreponha (não implementada no MVP).

---

## FORMULA_MARGIN_PRESERVED_V1

**Definição:** `margin_preserved = lost_gross_margin_do_nothing - lost_gross_margin_recommended_plan`

**Casos de borda:** pode ser negativo se o plano piorar a margem perdida
(a fórmula não esconde isso — se acontecer na prática, é bug em outro
lugar, não motivo pra clampar aqui).

**Implementação:** `src/domain/metrics/scenarioComparison.ts`

---

## FORMULA_NET_ECONOMIC_BENEFIT_V1

**Definição:** `net_economic_benefit = margin_preserved - incremental_transfer_and_handling_cost`

onde `incremental_transfer_and_handling_cost` é a soma de `transportCost + handlingCost` de todas as transferências aceitas.

**Implementação:** `src/domain/metrics/scenarioComparison.ts`

**Uso no M7:** exibido no topo da tela de Simulação junto com margem
preservada e custo logístico incremental — os três números que respondem
"valeu a pena agir?".

---

## Reposição CD→loja (M6, não é uma FORMULA_ID numerada — é uma regra de simulação)

Ver `docs/BUSINESS_RULES.md`, seção "Reposição de rotina CD→loja", e
`docs/DECISIONS.md`, ADR-005, para a motivação completa. Implementação em
`src/simulation/inbound/storeReplenishment.ts`.

---

## Fórmulas de geração sintética (M1, não simulação)

`FORMULA_SAFETY_STOCK_V1` e `FORMULA_ABC_CLASSIFICATION_V1` (acima) também
são usadas dentro dos geradores do M1 para produzir dados realistas — a
mesma fórmula, dois contextos de uso (geração e simulação).
