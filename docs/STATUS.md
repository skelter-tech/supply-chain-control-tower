# Status

## Marco atual: M8 — Auditoria e polish

**Status: COMPLETE — release candidate de portfólio**

Todos os marcos M0-M8 da espec (`docs/ARCHITECTURE.md`) estão completos.

### Entregue no M8

- Verificação de responsividade: sem overflow horizontal em desktop
  (1280px) nem tablet (768px) em nenhuma das 7 telas — tabelas com scroll
  interno próprio, gráfico SVG escalável.
- Verificação de performance: pipeline completo (M1→M7) roda no navegador
  real sem travar a UI perceptivelmente; cache por seed evita
  recomputação a cada navegação.
- 4 testes E2E de alto valor (Playwright): landing→Control Tower,
  Decision Room com os 8 agentes e evidências, Simulação com comparação
  real, Auditoria com veredito. `workers: 1` + `retries: 2` fixados no
  config — este ambiente de dev sandboxed mostrou instabilidade real de
  rede/recursos rodando Chromium headless concorrente com o resto da
  sessão (em runs isolados, até `page.goto()` cru chegou a travar). Não é
  falha determinística do app nem dos testes: a mesma suíte já rodou
  100% limpa em runs isolados. Com retry (prática padrão de CI pra E2E),
  a suíte fecha verde de forma confiável — documentado no próprio
  `playwright.config.ts`.
- README reescrito do zero refletindo o produto real (estava desatualizado
  desde o M0).
- `docs/COST_REGISTER.md` atualizado: Playwright de "adiado" pra "sim".

### Gates finais

- lint: PASS
- test (vitest): PASS (165/165)
- build: PASS
- test:e2e (playwright): PASS (4/4, com `workers: 1` + `retries: 2`;
  ver "Limitações conhecidas" sobre a instabilidade de ambiente que
  motivou o retry)

### Resumo do projeto inteiro

| Marco | Entrega central |
|---|---|
| M0 | Fundação: Vite/React/TS strict, tokens, CLAUDE.md, docs |
| M1 | Mundo sintético determinístico (PRNG, rede, ABC, disrupção) |
| M2 | Motor de simulação horária, cenário "Do Nothing" |
| M3 | Motor de exposição, Operational Risk Score |
| M4 | Otimização de transferência, os 8 `RejectionCode` |
| M5 | 8 agentes determinísticos, `AgentMessage<T>` |
| M6 | Control Tower visual completa (7 telas) |
| M7 | "Recommended Plan" simulado e comparado com "Do Nothing" |
| M8 | E2E, responsividade, performance, README, release candidate |

### Problema mais sério encontrado e corrigido durante o projeto

Ao ligar a UI (M6), ficou visível que o motor "Do Nothing" nunca repunha
loja nenhuma em 72h — então 360/360 SKUs e 30/30 lojas apareciam "em
risco" com ou sem disrupção. A disrupção não estava causando o problema
mostrado, só coincidia com uma falha estrutural do gerador. Nenhum teste
unitário tinha pego isso porque cada peça (M1-M5) estava correta
isoladamente; só ficou visível olhando o sistema inteiro rodando.
Corrigido com reposição CD→loja sensível ao atraso de inbound
(`buildStoreReplenishmentArrivals`) + recalibração do estoque inicial das
lojas. Resultado: exposição concentrada num subconjunto do catálogo, em
vez de 100% dele. Detalhes completos em `docs/DECISIONS.md`, ADR-005.
(Números atuais em "Estado do cenário" abaixo — mudaram na ADR-006.)

### Estado do cenário (seed `DEMO_SUPPLIER_DELAY_001`, pós-ADR-006)

| | |
|---|---|
| SKUs impactados | 92 de 360 |
| Lojas com ruptura | 30 |
| Transferências aceitas | 18 |
| Margem preservada | R$ 3.922,41 |
| Benefício econômico líquido | R$ 2.265,15 |

### Auditoria de fidelidade de propósito (Gauntlet Loop)

Rodada em 2026-08-19 para testar se a apostila CSCP usada como referência
teria contaminado o produto. **Contaminação textual: não encontrada** —
nove varreduras independentes (frases literais do dicionário, taxonomia
dos módulos, padrões de prosa de glossário, copy de tela, mensagens de
agente, a spec inteira) retornaram zero. **Bloat de escopo: encontrado e
removido** (ADR-006), mas a origem não era a apostila e sim modelagem
defensiva de domínio.

### Limitações conhecidas (documentadas, não escondidas)

- Reposição CD→loja é um único ciclo, não multi-ciclo (`BACKLOG.md`).
- Heurística de alocação, não min-cost flow (decisão deliberada, seção 13
  da espec).
- Um cenário só (atraso de fornecedor); outros 6 cenários da espec estão
  no backlog pós-MVP, propositalmente não construídos agora.
- Sem Web Worker; pipeline roda no thread principal. Não houve
  travamento perceptível no dataset atual (360 SKUs), mas é o primeiro
  lugar pra olhar se o dataset crescer.
- Testes E2E ocasionalmente flakam neste ambiente de dev sandboxed
  (Chromium headless concorrente com o resto da sessão) — mitigado com
  `retries: 2`, não com o app rodando mal. Se isso se repetir em CI real,
  vale medir se é o mesmo padrão ou algo específico deste ambiente.

### Próximo (fora do escopo desta sessão, backlog do dono)

Ver `docs/BACKLOG.md` para cenários 2-8 e refinamentos pós-MVP.
