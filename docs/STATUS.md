# Status

## Marco atual: M6 + M7 — Control Tower UX + comparação de cenário

**Status: COMPLETE**

Construídos juntos porque a tela de Simulação (seção 18.6 da espec) só
existe se o branch "Recommended Plan" (M7) já rodar — não fazia sentido
sequenciar como dois marcos isolados.

### Entregue

**M7 — Recommended Plan / comparação de cenário**
- `applyAcceptedTransfersToInventory` + `buildTransferArrivals`
  (`src/simulation/scenarios/recommendedPlan.ts`): doador perde as
  unidades na hora 0 (despacho), destino recebe na hora calculada pelo
  lead time (mesmo modelo do M4).
- `simulateHorizon` ganhou `extraArrivals` opcional — mesmo motor do M2,
  sem duplicar lógica.
- `FORMULA_MARGIN_PRESERVED_V1`, `FORMULA_NET_ECONOMIC_BENEFIT_V1`.
- Confirmado por teste: os dois branches usam a MESMA demanda realizada
  (seção 21), e o Recommended Plan nunca fica pior que Do Nothing.

**M6 — Control Tower UX**
- Pipeline único (`runScenarioComparison`, M2→M7) reutilizado pela UI e
  por TODOS os testes de integração — sem duas implementações divergentes.
- `useControlTowerData` + cache por seed (`getControlTowerData`) — o
  pipeline completo só roda uma vez, não a cada navegação entre telas.
- 6 telas: Live Feed (replay acelerado dos 8 agentes, play/pause/skip/
  replay, respeita `prefers-reduced-motion`), Exposição (tabela ordenada
  por risco), Rede (SVG com posições sintéticas e transferências aceitas),
  Decision Room (cronologia completa), Simulação (gráfico de linha
  comparativo + tabela de KPIs), Auditoria (veredito VERIFIED + premissas
  com valores reais + riscos do Red Team).
- Gráfico de comparação (`ComparisonLineChart`) construído do zero em SVG
  — sem nova dependência. Paleta validada com o script da skill dataviz
  (`--chart-do-nothing #f0554d`, `--chart-recommended #2c9d6e`, ΔE CVD
  8.6, dentro da faixa de luminosidade de modo escuro).

### Bug de integridade causal encontrado e corrigido (ADR-005)

Ao ligar a UI, ficou visível um problema que nenhum teste unitário tinha
pego: 360/360 SKUs e 30/30 lojas apareciam "em risco", com ou sem
disrupção — porque o motor nunca repunha loja nenhuma em 72h. A disrupção
não estava causando o problema, só coincidia com um problema estrutural
do gerador. Corrigido com `buildStoreReplenishmentArrivals` (reposição
CD→loja sensível ao atraso de inbound) + recalibração do multiplicador de
`onHand` inicial das lojas. Resultado: 116 SKUs / 29 lojas impactados —
dentro da faixa que a própria espec sugeria (seção 3: 100-160 SKUs).
Detalhes completos em `docs/DECISIONS.md`, ADR-005.

### Gates

- lint: PASS
- test: PASS (165/165)
- build: PASS

### Problemas conhecidos

- Reposição é um único ciclo (hora 24), não múltiplos — ver `BACKLOG.md`.
- `useControlTowerData` roda no thread principal (sem Web Worker); rodou
  bem no navegador real durante a verificação, sem travar a UI
  perceptivelmente. Se o dataset crescer, mover pra Web Worker (seção 29
  da espec já antecipa isso).

### Próximo (M8 — auditoria e polish)

- Painel de premissas visível (parcialmente já em `/control-tower/audit`).
- Tooltips acessíveis, estados de loading/erro (já existem versões
  básicas), revisão de performance, responsividade.
- Testes E2E de alto valor (Playwright, adiado até aqui de propósito).
- Release candidate de portfólio.
