# Supply Chain Autonomous Control Tower

**Detect. Challenge. Decide. Simulate.**

Uma Control Tower de supply chain que roda inteiramente no navegador: um
evento de disrupção acontece numa rede de varejo sintética, agentes
analíticos determinísticos investigam o impacto, propõem e rejeitam ações
entre si, um plano é selecionado e o resultado é simulado 72h à frente, com
e sem intervenção, lado a lado.

> Concepção e direção de produto: Rubens Santos. Ambiente de demonstração
> sintético.

## O que este projeto demonstra

Não é um dashboard de BI nem um chatbot com "personalidades de IA". É a
cadeia causal **evento → detecção → exposição → investigação →
alternativas → conflito → otimização → decisão → simulação →
consequência → auditoria** implementada como sistema, com todo número
rastreável até dado + fórmula + execução.

## Por que existe

Portfólio: mostrar construção de sistemas que entendem um problema de
negócio real de supply chain, não só interface. Ver
`docs/ARCHITECTURE.md` para a especificação completa do produto.

## Arquitetura

Client-side puro. React + TypeScript (strict) + Vite. Lógica de domínio e
motor de simulação são módulos TypeScript puros, testáveis sem React (ver
`src/domain`, `src/simulation`, `src/optimization`, `src/agents`). UI em
`src/features` consome esses módulos via hooks, nunca contém regra de
negócio própria.

## Dados sintéticos

Toda a rede (Aurora Retail Group: 2 DCs, 30 lojas, 8 fornecedores, 300-600
SKUs) é gerada por um PRNG seedado local. Mesma seed = mesmo mundo, sempre.
Nenhum dado real de empresa entra neste repositório.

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
npm run lint
npm run test
npm run build
```

## O que "agentes" significa aqui

Módulos analíticos determinísticos (Sentinel, Demand, Supply, Logistics,
Finance, Red Team, Orchestrator, Audit), não chamadas de LLM. Cada um
consome saída estruturada do motor de simulação e devolve achados/propostas
estruturados — nunca inventa número. A arquitetura permite substituir um
agente determinístico por um agente com raciocínio de LLM no futuro (ver
seção 40 de `docs/ARCHITECTURE.md`), mas o motor de simulação continua
sendo a única fonte de verdade numérica.

## Limitações atuais

Marco M0: apenas fundação (tooling, arquitetura de pastas, tela de
entrada). Sem simulação, sem agentes, sem dados ainda — ver
`docs/STATUS.md` para o marco corrente.

## Material de referência

Fórmulas de supply chain usadas (safety stock, reorder point, ABC, fill
rate) são conhecimento de mercado padrão. Nenhum texto de material com
copyright (incluindo apostilas de certificação) foi copiado para este
repositório — ver `docs/COST_REGISTER.md`, seção "Licenciamento".
