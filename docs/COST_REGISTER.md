# Cost Register

Toda dependência ou serviço externo considerado é classificado:

- `FREE_LOCAL` — roda no navegador, sem chamada de rede.
- `FREE_OPEN_SOURCE` — biblioteca open source, sem custo de uso.
- `EXISTING_OWNER_TOOL` — ferramenta que o dono já possui, não é dependência
  do produto em si.
- `POTENTIALLY_BILLABLE` — pode gerar custo. Fica desativado por padrão,
  atrás de adapter, documentado aqui e nunca habilitado sem aprovação
  explícita do dono.
- `REJECTED_COST` — avaliado e recusado por gerar custo sem justificativa
  suficiente.

Qualquer item `POTENTIALLY_BILLABLE` permanece desabilitado no MVP.

## Registro

| Componente | Classificação | Permitido no MVP? | Notas |
|---|---|---:|---|
| Claude Code (acesso de desenvolvimento) | EXISTING_OWNER_TOOL | Sim | Não configurar billing de API |
| React | FREE_OPEN_SOURCE | Sim | Client-side |
| TypeScript | FREE_OPEN_SOURCE | Sim | Strict mode |
| Vite | FREE_OPEN_SOURCE | Sim | Build tool |
| react-router-dom | FREE_OPEN_SOURCE | Sim | Evita reimplementar roteamento/URL sync na mão |
| oxlint | FREE_OPEN_SOURCE | Sim | Lint local, zero config de parser |
| Vitest | FREE_OPEN_SOURCE | Sim | Test runner |
| React Testing Library | FREE_OPEN_SOURCE | Sim | Testes de componente |
| jsdom | FREE_OPEN_SOURCE | Sim | Ambiente de teste |
| CSS Modules | FREE_LOCAL | Sim | Nativo no Vite, sem dependência extra |
| Browser Web Worker | FREE_LOCAL | Sim | Para simulação pesada, se necessário |
| localStorage | FREE_LOCAL | Sim | Preferências leves |
| Fixtures sintéticas | FREE_LOCAL | Sim | Geradas por PRNG seedado local |
| Playwright | FREE_OPEN_SOURCE | Sim | 4 testes E2E de alto valor (M8), rodando com `workers: 1` neste ambiente |
| Anthropic API | POTENTIALLY_BILLABLE | Não | Adapter futuro apenas, ver seção 40 de ARCHITECTURE.md |
| OpenAI API | POTENTIALLY_BILLABLE | Não | Futuro apenas |
| Banco hospedado (Firebase/Supabase/etc.) | POTENTIALLY_BILLABLE | Não | Não necessário |
| API de mapa paga | POTENTIALLY_BILLABLE | Não | Rede desenhada em SVG |
| Solver de otimização comercial | POTENTIALLY_BILLABLE | Não | Heurística/min-cost flow local |
| Analytics/telemetria SaaS | POTENTIALLY_BILLABLE | Não | Não necessário |

## Licenciamento (não é custo, é risco jurídico)

| Item | Risco | Decisão |
|---|---|---|
| Apostila CSCP 2023-2024 (APICS/ASCM) | Copyright explícito, "uso pessoal educacional, proibida reprodução/distribuição" | Usada apenas como referência de estudo do dono do projeto. Nenhum trecho de texto, definição ou exemplo da apostila é copiado, parafraseado de perto ou embutido no código, docs ou UI deste repositório. Fórmulas de supply chain citadas (safety stock, EOQ, ABC, fill rate) são conhecimento de mercado padrão, não expressão protegida da APICS. |
