# Status

## Marco atual: M3 — Motor de exposição

**Status: COMPLETE**

### Entregue

- `FORMULA_OPERATIONAL_RISK_SCORE_V1` (`src/domain/metrics/operationalRiskScore.ts`):
  score explicável 0-100, 6 fatores ponderados (urgência, classe ABC,
  promoção, margem em risco, lojas afetadas, falta de substituto na rede).
  Pesos e constantes de referência documentados em `docs/FORMULAS.md`,
  explicitamente rotulado como não-probabilístico.
- `buildExposureReport` (`src/simulation/exposure/buildExposureReport.ts`):
  combina o resultado da simulação "Do Nothing" (M2) com classificação ABC,
  promoções e posições de inventário (M1) em registros de exposição por
  SKU-loja — só entram combinações com ruptura real, ordenadas por risco.
- Resumo agregado: SKUs impactados, lojas impactadas, SKUs
  campaign-sensitive, margem total em risco, hora da primeira ruptura.
- 17 testes novos: fórmula (monotonicidade em cada um dos 6 fatores,
  pesos somando 1, saturação em cenários extremos), construção do
  relatório (unitário) e integração com o mundo real (reprodutibilidade,
  coerência entre soma dos registros e KPI da simulação).

### Gates

- lint: PASS
- test: PASS (71/71)
- build: PASS

### Bug corrigido durante o marco

Os testes de integração pesados (mundo de ~10 mil combinações loja×SKU,
simulação de 72h) estouravam o timeout padrão do Vitest (5s) quando a
suíte inteira rodava em paralelo sob contenção de CPU — passavam isolados,
falhavam juntos. Aumentado `testTimeout` global para 20s em
`vite.config.ts`, com o motivo documentado no comentário. Não é
flakiness disfarçada: é o dataset sendo genuinamente pesado.

### Próximo (M4 — otimização de transferência)

- Superávit de doador (respeitando safety stock e cobertura mínima).
- Pares doador-recipiente viáveis, custo de transporte, `RejectionCode`.
- Heurística de alocação (ou min-cost flow) explicável.
- Primeira vez que "Recommended Plan" existe como alternativa a "Do
  Nothing" — ainda sem UI, mas com a mesma `demandRealization`
  compartilhada entre os dois branches (integridade de comparação,
  seção 21 da espec).
