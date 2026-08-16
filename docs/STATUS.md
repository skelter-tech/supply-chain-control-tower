# Status

## Marco atual: M4 — Otimização de transferência

**Status: COMPLETE**

### Entregue

- `FORMULA_DONOR_SURPLUS_V1` / `FORMULA_COVERAGE_HOURS_V1`
  (`src/optimization/constraints/donorSurplus.ts`): excedente de um
  doador protegido por `max(safety_stock, cobertura_mínima_24h)`. CDs usam
  demanda agregada de rede (não vendem direto ao consumidor).
- `FORMULA_NETWORK_DISTANCE_V1` / `FORMULA_TRANSFER_LEAD_TIME_V1`
  (`src/domain/metrics/networkDistance.ts`): distância euclidiana no plano
  sintético + tempo de viagem estimado, sem nenhuma API de mapa.
- `FORMULA_TRANSFER_COST_V1` (`src/domain/metrics/transferCost.ts`):
  custo de transporte (fixo + distância) e handling (por unidade).
- `FORMULA_NET_TRANSFER_BENEFIT_V1` (`src/domain/metrics/transferBenefit.ts`):
  margem preservada menos custos logísticos.
- `evaluateTransferFeasibility` (`src/optimization/constraints/`):
  centraliza os 8 `RejectionCode` da espec, todos gerados e testados
  individualmente, incluindo a distinção real entre
  `INSUFFICIENT_DONOR_STOCK` e `LOW_PRIORITY`.
- `allocateTransfers` (`src/optimization/allocation/`): heurística
  explicável (não é solver/min-cost flow) que ranqueia recipientes por
  Operational Risk Score, escolhe o melhor doador viável por recipiente, e
  deduz o excedente alocado antes de seguir pro próximo — produz
  competição real entre recipientes por doador limitado.
- `TransferProposal` (`src/domain/entities/transferProposal.ts`) — tipo
  fiel à espec original, seção 7.
- Rodado sobre o mundo real do MVP: gera propostas com trade-off genuíno
  (algumas viáveis, outras rejeitadas por motivo real, não teatral).
- 40 testes novos (111 no total): fórmulas, os 8 códigos de rejeição
  isolados, cenários de alocação controlados (LOW_PRIORITY por disputa de
  doador, ARRIVES_TOO_LATE, CASE_PACK_CONSTRAINT, escolha do doador de
  maior benefício) e integração com o mundo real (reprodutibilidade,
  invariantes básicas).

### Gates

- lint: PASS
- test: PASS (111/111)
- build: PASS

### Bugs corrigidos durante o marco

1. Teste `LOW_PRIORITY` estava mal desenhado: um recipiente também é dono
   de uma posição de estoque (precisa ser, pra existir como recipiente), o
   que o torna candidato a doador — inclusive pra outro recipiente. O
   primeiro desenho do cenário deixava essa "doação fraca" vencer por
   estar mais perto, mascarando o caso que o teste queria provar.
   Corrigido reposicionando as lojas do cenário de teste.
2. `tsc -b` (não o `vitest`) pegou um erro real de tipo num teste:
   `string.split(':')[0]` é `string | undefined` sob
   `noUncheckedIndexedAccess`. `npm run test` sozinho não teria pego isso
   — é exatamente por isso que os 3 gates (lint/test/build) rodam juntos,
   nunca só um.
3. `testTimeout` precisou subir de 20s pra 45s: a suíte de reprodutibilidade
   do M4 roda o pipeline completo (mundo + simulação + exposição +
   alocação) duas vezes seguidas, e isso passa de 20s sob contenção com o
   resto da suíte rodando em paralelo.

### Próximo (M5 — agentes analíticos)

- Sentinel, Demand, Supply, Logistics, Finance, Red Team, Orchestrator,
  Audit — módulos determinísticos (não LLM) que consomem os motores já
  prontos (M1-M4) e devolvem `AgentMessage<T>` estruturado.
- Finance precisa ser capaz de rejeitar propostas de Logistics — isso já
  existe de fato via `NEGATIVE_NET_BENEFIT`, o agente só precisa expor
  essa rejeição como uma "voz" narrativa audível.
- Red Team precisa achar pelo menos uma objeção legítima quando ela
  existir — candidato natural: quando `allocateTransfers` aceita uma
  transferência cujo `sourcePostTransferCoverageHours` fica próximo do
  piso protegido, isso é munição real pro Red Team, não teatro.
