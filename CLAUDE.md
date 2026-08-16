# CLAUDE.md — Supply Chain Autonomous Control Tower

Leia antes de qualquer alteração. Este arquivo é específico deste projeto e
tem prioridade sobre convenções genéricas para tarefas daqui.

## O que é isto

Control Tower autônoma de Supply Chain, portfólio-grade: um evento de
disrupção acontece, agentes analíticos determinísticos investigam, propõem
e rejeitam ações, um plano é selecionado e o usuário simula 72h com e sem
intervenção. Ver `docs/ARCHITECTURE.md` para a espec completa original.

Objetivo de percepção: quem vir o projeto pronto deve pensar "eu quero esse
sujeito trabalhando com os problemas da minha empresa."

## Regras inegociáveis

1. **CUSTO ZERO.** Nenhuma dependência, API, hosting, banco, telemetria ou
   solver pago. Tudo roda client-side, estático, sem backend obrigatório.
   Qualquer integração paga futura vira adapter documentado em
   `docs/COST_REGISTER.md` como `POTENTIALLY_BILLABLE`, e fica **desativada**.
2. **SEM NÚMERO INVENTADO.** Todo KPI, valor financeiro e recomendação vem
   de código determinístico ou do motor de simulação. Agentes narram, não
   inventam.
3. **DADOS 100% SINTÉTICOS.** Nenhum dado real de empregador, nenhuma
   metodologia de negócio real. Empresa fictícia (Aurora Retail Group).
4. **NENHUM TEXTO DA APOSTILA CSCP/APICS ENTRA NO CÓDIGO.** Fórmulas de
   supply chain padrão de mercado (safety stock, EOQ, ABC, fill rate) são
   conhecimento de domínio livre. Mas nenhum trecho do material APICS
   (copyright, uso pessoal educacional apenas) pode ser copiado, parafraseado
   de perto, ou embutido em qualquer string, comentário ou doc deste repo.
5. Regra de arquitetura não muda sem motivo declarado. TypeScript strict,
   sem `any` sem justificar, lógica de domínio separada de UI, nenhuma regra
   de negócio só dentro de componente.

## Stack

React + TypeScript (strict) + Vite. CSS Modules com tokens em
`src/styles/tokens.css`. Vitest + React Testing Library. `react-router-dom`
para navegação entre telas (evita reimplementar roteamento na mão).
`oxlint` para lint (mais rápido que ESLint, zero configuração de parser).

## Comandos

```bash
npm run dev      # servidor local
npm run lint      # oxlint
npm run test      # vitest run (CI mode)
npm run test:watch
npm run build     # tsc -b && vite build
```

Um marco só está completo quando `lint`, `test` e `build` passam.

## Convenções de nomenclatura

- Pastas de domínio em inglês (`domain`, `simulation`, `agents`), copy de UI
  em português do Brasil.
- Tipos e componentes em PascalCase, hooks em `useXxx`, arquivos de estilo
  `Componente.module.css` ao lado do componente.
- IDs de fórmula versionados: `FORMULA_NOME_V1` (ver seção 28/9 da espec
  original em `docs/ARCHITECTURE.md`).

## Marco atual

Ver `docs/STATUS.md`. Não pule marco: a espec original manda construir M0,
depois M1, um de cada vez, com gate de lint/test/build a cada entrega.

## Documentação obrigatória

Ao fechar um marco, atualizar `docs/STATUS.md` (o que foi feito, o que
falta) e `docs/COST_REGISTER.md` se alguma dependência nova entrou.
Decisões arquiteturais relevantes viram entrada curta em `docs/DECISIONS.md`.
