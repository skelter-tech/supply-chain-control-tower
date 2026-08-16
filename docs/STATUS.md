# Status

## Marco atual: M0 — Repositório + fundações

**Status: COMPLETE**

### Entregue

- App Vite + React 19 + TypeScript strict (`strict`, `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes` ligados).
- `oxlint` configurado, `npm run lint` limpo.
- Vitest + React Testing Library configurados, 1 teste passando
  (`LandingPage.test.tsx`).
- Design tokens (`src/styles/tokens.css`) e reset (`src/styles/reset.css`)
  com estética dark command-center, `prefers-reduced-motion` respeitado.
- Roteamento básico (`react-router-dom`): `/` (landing) e `/control-tower`
  (stub, sem simulação ainda — proposital, M0 não implementa domínio).
- Arquitetura de pastas completa de `src/` (domain, data, simulation,
  optimization, agents, decision, features, components, hooks, workers,
  utils, test) com README curto em cada pasta de fronteira de domínio.
- `CLAUDE.md` do projeto, `docs/ARCHITECTURE.md` (espec original
  versionada), `docs/COST_REGISTER.md` populado, `docs/BUSINESS_RULES.md`,
  `docs/FORMULAS.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.
- `.claude/agents/cost-guardian.md`.

### Gates

- lint: PASS
- test: PASS (1/1)
- build: PASS (`tsc -b && vite build`, dist gerado)

### Problemas conhecidos

- Nenhum.

### Próximo (M1 — mundo sintético)

- PRNG seedado interno (`src/simulation/random`).
- Gerador determinístico de rede: 2 DCs, 30 lojas, 8 fornecedores,
  300-600 SKUs sintéticos, 6 categorias.
- Classificação ABC por valor de venda anualizado.
- Evento de disrupção semente: `DEMO_SUPPLIER_DELAY_001`.
- Validação de dados gerados (seção 44 de `ARCHITECTURE.md`).
