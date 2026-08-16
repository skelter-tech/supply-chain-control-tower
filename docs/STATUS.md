# Status

## Marco atual: M2 — Simulação baseline 72h

**Status: COMPLETE**

### Entregue

- Amostrador de Poisson determinístico (`src/simulation/demand/poissonSampler.ts`):
  base da geração de demanda horária, sempre não-negativo, testado por
  convergência de média.
- Realização de demanda pré-computada UMA vez por seed
  (`src/simulation/demand/demandRealization.ts`): "Do Nothing" e o futuro
  "Recommended Plan" (M7) vão consumir exatamente o mesmo mapa, garantindo
  a integridade de comparação de cenário (seção 21 da espec).
- Cálculo de chegada efetiva de inbound (`src/simulation/inbound/inboundArrivals.ts`):
  pedidos `DELAYED` chegam `delayHours` depois do esperado original,
  `CANCELLED` nunca chega.
- `FORMULA_LOST_SALES_V1`, `FORMULA_LOST_REVENUE_V1`, `FORMULA_LOST_MARGIN_V1`,
  `FORMULA_FILL_RATE_V1` — implementadas, testadas, documentadas em
  `docs/FORMULAS.md`.
- Motor de simulação horária (`src/simulation/engine/simulateHorizon.ts`):
  72 ticks, aplica chegadas de inbound, consome demanda pré-computada,
  nunca deixa `onHand` negativo (invariante verificado em runtime), calcula
  KPIs agregados (lost sales, lost revenue, lost margin, fill rate, lojas
  em risco, primeira hora de ruptura).
- Cenário "Do Nothing" rodado sobre o mundo real do MVP
  (`DEMO_SUPPLIER_DELAY_001`): a disrupção da Alfa Supply produz efeito
  operacional mensurável de fato (perda de venda > 0, pelo menos uma loja
  em risco), não é só um número zerado.
- 54 testes no total (32 novos neste marco): amostrador, realização de
  demanda, chegadas de inbound, as 4 fórmulas, motor de simulação
  (unitário com cenários controlados + integração com o mundo real).

### Gates

- lint: PASS
- test: PASS (54/54)
- build: PASS

### Problemas conhecidos / a refinar

- Mesmo item do M1: calibrar com precisão o tamanho da disrupção (100-160
  SKUs afetados) fica mais fácil visualmente em M3.
- O motor ainda não modela chegada de inbound em lojas (só em DCs) nem
  transferências (M4) — é o esperado para "Do Nothing": lojas só
  consomem do estoque inicial nos próximos 72h se nada for feito.

### Próximo (M3 — motor de exposição)

- Mapeamento de SKUs/lojas impactados a partir da disrupção (antes de
  simular: "o que está em risco", não "o que aconteceu").
- Time-to-stockout, margem em risco, exposição a campanha, Operational
  Risk Score (seção 9 da espec).
- Primeira tela de UI que mostra dado real do motor (M6 é quando a UI
  completa da Control Tower nasce, mas a exposição pode alimentar telas
  de diagnóstico já em M3/M4).
