# Supply Chain Autonomous Control Tower

**Detect. Challenge. Decide. Simulate.**

Uma Control Tower de supply chain que roda inteiramente no navegador: um
evento de disrupção acontece numa rede de varejo sintética (Aurora Retail
Group), 8 agentes analíticos determinísticos investigam o impacto, propõem
e rejeitam ações entre si, um plano é selecionado e o resultado é simulado
72h à frente — com e sem intervenção, lado a lado, com trilha de auditoria
completa.

**[▶ Ver a demo ao vivo](https://supply-chain-control-tower-thev-labs-s-projects.vercel.app)**

> Concepção e direção de produto: Rubens Santos. Ambiente de demonstração
> sintético.

## O que este projeto demonstra

Não é um dashboard de BI nem um chatbot com "personalidades de IA". É a
cadeia causal **evento → detecção → exposição → investigação →
alternativas → conflito → otimização → decisão → simulação →
consequência → auditoria** implementada como sistema, com todo número
rastreável até dado + fórmula + execução — nunca inventado por um agente.

## As telas

1. **Landing** — "Uma empresa está operando. Algo acabou de dar errado."
2. **Live Feed** — replay acelerado dos 8 agentes investigando a
   disrupção, em ordem, com play/pause/skip/replay.
3. **Exposição** — SKU-loja em risco real (não previsão), ordenado por
   Operational Risk Score, com classe ABC, promoção e margem em risco.
4. **Rede** — mapa SVG sintético com doadores, lojas em risco e as
   transferências aceitas do plano recomendado.
5. **Decision Room** — cronologia completa e inspecionável dos 8 agentes,
   cada mensagem com evidências rastreáveis até o dado de origem.
6. **Simulação** — "Do Nothing" vs "Recommended Plan" lado a lado, gráfico
   de vendas perdidas acumuladas e comparação de KPIs ao final de 72h.
7. **Auditoria** — veredito VERIFIED (ou não), premissas assumidas com
   valores reais, riscos não resolvidos levantados pelo Red Team.

## Arquitetura

Client-side puro. React + TypeScript (strict) + Vite. Lógica de domínio,
motor de simulação, otimização e agentes são módulos TypeScript puros,
testáveis sem React (`src/domain`, `src/simulation`, `src/optimization`,
`src/agents`). `runScenarioComparison` (`src/simulation/scenarios/`) é o
pipeline único M2→M7 — a mesma função que a UI usa e que todo teste de
integração usa, pra nunca haver duas implementações divergentes. UI em
`src/features` consome esses módulos via hooks, nunca contém regra de
negócio própria.

## Dados sintéticos

Toda a rede (2 DCs, 30 lojas, 8 fornecedores, 360 SKUs em 6 categorias) é
gerada por um PRNG seedado local (`DEMO_SUPPLIER_DELAY_001`). Mesma seed =
mesmo mundo, sempre. Nenhum dado real de empresa entra neste repositório.

## Custo runtime: zero

Sem API paga, sem backend obrigatório, sem banco hospedado, sem mapa pago.
Ver `docs/COST_REGISTER.md` para a classificação de cada dependência.

## Como rodar

```bash
npm install
npm run dev
```

## Como testar

```bash
npm run lint       # oxlint
npm run test       # vitest — 165 testes unitários e de integração
npm run build      # tsc -b && vite build
npm run test:e2e   # playwright — 4 fluxos de ponta a ponta (precisa do dev server rodando)
```

## O que "agentes" significa aqui

Módulos analíticos determinísticos (Sentinel, Demand, Supply, Logistics,
Finance, Red Team, Orchestrator, Audit), **não chamadas de LLM**. Cada um
consome saída estruturada dos motores (mundo sintético, simulação,
exposição, otimização de transferência) e devolve um `AgentMessage<T>`
estruturado — nunca inventa número. Red Team só levanta objeção quando os
dados já calculados sustentam uma de verdade (cobertura de doador
apertada, concentração num único doador, cobertura parcial da perda).
Audit recalcula tudo de forma independente antes de aprovar. A arquitetura
permite substituir um agente determinístico por um agente com raciocínio
de LLM no futuro (ver seção 40 de `docs/ARCHITECTURE.md`), mas o motor de
simulação continua sendo a única fonte de verdade numérica.

## Limitações atuais

- Reposição CD→loja é um único ciclo (hora 24 do horizonte), não múltiplos
  — ver `docs/DECISIONS.md`, ADR-005, e `docs/BACKLOG.md`.
- Alocação de transferência é uma heurística explicável (melhor doador por
  recipiente, por prioridade), não min-cost flow nem solver comercial —
  decisão deliberada, ver seção 13 de `docs/ARCHITECTURE.md`.
- Um cenário só (atraso de fornecedor). Outros cenários (pico de promoção,
  capacidade de CD, disrupção regional) estão no backlog pós-MVP.
- Pipeline roda no thread principal, sem Web Worker — não houve travamento
  perceptível no dataset atual, mas é o próximo passo se o dataset crescer.

Estado completo do projeto, marco a marco, em `docs/STATUS.md`.

## Material de referência

Fórmulas de supply chain usadas (safety stock, reorder point, ABC, fill
rate, EOQ) são conhecimento de mercado padrão. Nenhum texto de material
com copyright (incluindo apostilas de certificação) foi copiado para este
repositório — ver `docs/COST_REGISTER.md`, seção "Licenciamento".
