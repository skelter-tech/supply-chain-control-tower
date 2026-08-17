# Status

## Marco atual: M5 — Agentes analíticos

**Status: COMPLETE**

### Entregue

- `AgentMessage<T>` (`src/agents/agentMessage.ts`) — contrato fiel à
  espec, seção 15.
- 8 agentes determinísticos (`src/agents/{sentinel,demand,supply,
  logistics,finance,redTeam,orchestrator,audit}`), cada um uma leitura
  estruturada diferente do que M1-M4 já calcularam — nenhum recalcula ou
  inventa número:
  - **Sentinel**: mapeia SKUs/nós impactados a partir do `DisruptionEvent`.
  - **Demand**: espelha o `ExposureReport` (M3), destaca top 10 por risco.
  - **Supply**: identifica quais SKUs em risco têm/não têm doador na rede
    (reusa `calculateNetworkDonorSurplus` do M4).
  - **Logistics**: relata o conjunto completo de `TransferProposal` (M4).
  - **Finance**: isola as rejeições por `NEGATIVE_NET_BENEFIT`, soma
    margem preservada real — capaz de rejeitar Logistics de verdade.
  - **Red Team**: 3 objeções genuínas e testadas (cobertura de doador
    apertada, concentração num único doador, cobertura parcial da perda)
    — nunca fabrica desacordo.
  - **Orchestrator**: agrega aceito/rejeitado/racional/premissas (com os
    valores REAIS das constantes, não texto solto) /riscos não resolvidos.
  - **Audit**: recalcula independentemente margem e unidades evitadas,
    verifica rota duplicada e consistência feasible/rejectionReasons —
    `verified=false` de verdade quando algo não bate.
- `runAgentChain` — encadeia os 8 na ordem causal, produz mensagens em
  ordem cronológica pronta pra Decision Room (M6).
- Refatoração: `calculateNetworkDonorSurplus` extraído de dentro de
  `allocateTransfers` pra `optimization/constraints/`, reusado pelo
  Supply Agent — mesma fonte de verdade, não duas implementações.
- 39 testes novos (150 no total): cada agente isolado + integração da
  cadeia completa sobre o mundo real (reprodutibilidade, Audit aprovando
  um plano genuíno, Finance só rejeitando por motivo econômico).

### Gates

- lint: PASS
- test: PASS (150/150)
- build: PASS

### Problemas conhecidos

- Nenhum.

### Próximo (M6 — Control Tower UX)

Primeira vez que tudo isso ganha tela. Landing (M0) → Live Feed dos 8
agentes → KPI header → Network (SVG) → Exposure → Decision Room. Esse é o
marco onde a régua de prioridade da espec (seção 48) mais importa:
correção numérica > integridade causal > credibilidade de domínio >
explicabilidade > qualidade de decisão > UX > polish visual > animação.
