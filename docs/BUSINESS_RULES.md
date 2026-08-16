# Business Rules

Regras operacionais separadas das fórmulas (que ficam em `FORMULAS.md`).
A preencher conforme os marcos M1-M4 implementam o domínio. Ver seção 12 e
26 de `ARCHITECTURE.md` para o desenho original.

## Restrições de transferência (M4)

- Um nó doador nunca pode transferir estoque abaixo de
  `max(safety_stock, cobertura_mínima_configurável)`.
- Cobertura mínima padrão do doador: 24h (configurável no painel de
  premissas).
- Transferência com benefício econômico líquido negativo é rejeitada, a
  menos que uma constraint estratégica de nível de serviço a sobreponha
  explicitamente.

## Códigos de rejeição (M4/M5)

`INSUFFICIENT_DONOR_STOCK`, `DONOR_COVERAGE_BREACH`, `NEGATIVE_NET_BENEFIT`,
`CAPACITY_EXCEEDED`, `ARRIVES_TOO_LATE`, `CASE_PACK_CONSTRAINT`,
`LOW_PRIORITY`, `DUPLICATE_ACTION`.

Toda proposta rejeitada expõe o código + motivo em linguagem natural.

## Integridade da comparação de cenário (M7)

"Do Nothing" e "Recommended Plan" partem exatamente do mesmo estado de
inventário, inbound, disrupção e realização de demanda. Só a intervenção
operacional difere. Testes devem falhar se os branches divergirem.
