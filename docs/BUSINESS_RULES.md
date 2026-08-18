# Business Rules

Regras operacionais separadas das fórmulas (que ficam em `FORMULAS.md`).
A preencher conforme os marcos M1-M4 implementam o domínio. Ver seção 12 e
26 de `ARCHITECTURE.md` para o desenho original.

## Reposição de rotina CD→loja (M6, ver ADR-005)

- Injeção única na hora 24 do horizonte, chegada efetiva na hora 28
  (4h de lead time). Não é um replenishment contínuo — é uma
  simplificação deliberada, documentada como tal.
- Cada loja é atendida pelo CD geometricamente mais próximo
  (`calculateNetworkDistance`).
- O CD só embarca o que sobra acima do próprio safety stock, já
  considerando qualquer atraso de inbound (a mesma disrupção que atrasa o
  CD reduz o que ele pode repor pras lojas — é o elo causal real entre
  disrupção e ruptura em loja).
- Se a demanda de reposição das lojas servidas excede o excedente do CD,
  o excedente é rateado proporcionalmente ao shortfall de cada loja.
- Roda igual nos dois branches (`Do Nothing` e `Recommended Plan`), cada
  um com seu próprio estado de inventário (o `Recommended Plan` já
  refletindo as transferências aceitas) — não é "demanda", é operação de
  rotina, então não precisa ser idêntica entre branches (diferente da
  regra de demanda da seção abaixo).

## Restrições de transferência (M4)

- Um nó doador nunca pode transferir estoque abaixo de
  `max(safety_stock, cobertura_mínima_configurável)`.
- Cobertura mínima padrão do doador: 24h (configurável no painel de
  premissas).
- Transferência com benefício econômico líquido negativo é rejeitada, a
  menos que uma constraint estratégica de nível de serviço a sobreponha
  explicitamente.

## Códigos de rejeição (implementados no M4)

`INSUFFICIENT_DONOR_STOCK`, `DONOR_COVERAGE_BREACH`, `NEGATIVE_NET_BENEFIT`,
`CAPACITY_EXCEEDED`, `ARRIVES_TOO_LATE`, `CASE_PACK_CONSTRAINT`,
`LOW_PRIORITY`, `DUPLICATE_ACTION`. Todos os 8 são gerados e testados em
`src/optimization/constraints/evaluateTransferFeasibility.ts`.

Toda proposta rejeitada expõe o código + motivo em linguagem natural
(`"CODE: texto explicando"`), nunca só o código sozinho.

Distinção entre `INSUFFICIENT_DONOR_STOCK` e `LOW_PRIORITY`: o primeiro
significa que o doador **nunca** teve excedente pra esse SKU; o segundo
significa que o doador tinha excedente, mas ele já foi todo alocado pra um
recipiente de maior Operational Risk Score antes deste. São fatos
diferentes e exigem leitura diferente do usuário.

## Heurística de alocação (M4)

Um doador candidato é **qualquer** outro nó da rede (loja ou CD) que
carregue uma posição de estoque para o SKU em risco — inclusive outra loja
também em risco pode, em tese, ser candidata a doadora de uma terceira
(embora na prática seu excedente costume ser zero). Para cada recipiente,
só a **melhor** proposta entre todos os candidatos é retida (maior
benefício líquido entre os viáveis; menos ruim entre os inviáveis, pra
manter auditoria). Não é multi-sourcing: um recipiente recebe de no máximo
um doador por proposta no MVP.

Recipientes são processados na ordem de prioridade que já vem do
Operational Risk Score (`buildExposureReport`), e o excedente de um doador
é decrementado a cada alocação viável — é isso que faz um recipiente de
menor prioridade herdar `LOW_PRIORITY` quando o excedente já acabou.

## Agentes analíticos (M5)

Os 8 agentes (`src/agents/`) são módulos determinísticos — nunca chamada
de LLM. Cada um só lê o que os motores (M1-M4) já calcularam e devolve um
`AgentMessage<T>` estruturado (`src/agents/agentMessage.ts`). A regra de
ouro: **agente nenhum recalcula nem inventa número** — cada um é uma
leitura/agrupamento diferente da mesma fonte de verdade.

| Agente | Lê de | Não faz |
|---|---|---|
| Sentinel | `DisruptionEvent` + `InboundOrder[]` (M1) | Não avalia exposição nem propõe ação |
| Demand | `ExposureReport` (M3) | Não recalcula risco, só espelha e destaca top 10 |
| Supply | `calculateNetworkDonorSurplus` (M4) | Não decide qual doador vai pra qual recipiente — isso é do Logistics |
| Logistics | `TransferProposal[]` completo (M4) | Não julga economia — só relata o que existe |
| Finance | `TransferProposal[]`, filtra `NEGATIVE_NET_BENEFIT` | Não mexe em restrição logística (distância, capacidade) |
| Red Team | `TransferProposal[]` aceitas + `ExposureReport` | Só objeta quando os dados sustentam — nunca teatro |
| Orchestrator | Tudo acima | Não tem revisão iterativa de plano rejeitado no MVP (backlog) |
| Audit | `OrchestratorRecommendation` | Recalcula independente — nunca confia no total reportado |

`runAgentChain` (`src/agents/runAgentChain.ts`) encadeia os 8 na ordem
causal da espec (seção 2) e monta `messages: AgentMessage<unknown>[]` já
em ordem cronológica — é o que a Decision Room (M6) vai consumir direto.

## Integridade da comparação de cenário (M7)

"Do Nothing" e "Recommended Plan" partem exatamente do mesmo estado de
inventário, inbound, disrupção e realização de demanda. Só a intervenção
operacional difere. Testes devem falhar se os branches divergirem.
