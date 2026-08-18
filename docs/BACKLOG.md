# Backlog

## MVP (M0-M8, nesta ordem, ver STATUS.md para o marco atual)

M0 fundação · M1 mundo sintético · M2 simulação baseline 72h · M3 motor de
exposição · M4 otimização de transferência · M5 agentes analíticos · M6 UX
da Control Tower · M7 comparação de cenário · M8 auditoria e polish.

## Post-MVP (não construir antes do MVP estar completo)

- Reposição CD→loja multi-ciclo (hoje é uma injeção única na hora 24, ver
  ADR-005 em `DECISIONS.md`): modelar 2-3 ciclos ao longo das 72h e
  capacidade de handling do CD por hora tornaria a exposição ainda mais
  realista, mas é escopo maior que o MVP precisa.
- Cenário 2: pico de demanda por promoção.
- Cenário 3: restrição de capacidade de DC.
- Cenário 4: disrupção regional (rota/nó bloqueado).
- Cenário 5: tuning de política multi-echelon.
- Cenário 6: human-in-the-loop (usuário sobrepõe recomendação).
- Cenário 7: upload de CSV próprio, 100% local.
- Monte Carlo local (100-500 réplicas) para distribuição de lost sales/
  stockout/margem.
- Playwright E2E (adiado para M8).
- `.claude/agents/`: architecture-reviewer, supply-chain-domain,
  simulation-reviewer, frontend-reviewer, qa-auditor (cost-guardian já
  criado em M0).

## Experimentos / futuro condicionado a aprovação explícita

- Cenário 8: adapter de raciocínio LLM real. Requer: aprovação do dono,
  modelo de custo explícito por uso, secret handling server-side, budget de
  token, spend limit, fallback determinístico. O motor de simulação
  continua sendo a fonte de verdade numérica, LLM nunca vira o motor
  contábil.
- Glossário local de termos de supply chain (busca determinística, zero
  custo, sem embedding pago) para os painéis de explicabilidade — usar
  definições próprias/genéricas de mercado, nunca texto extraído de
  material com copyright.
