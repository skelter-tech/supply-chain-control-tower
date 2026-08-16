# Decisions (ADR curto)

## ADR-001 — oxlint em vez de ESLint

**Decisão:** usar `oxlint` (já vem no scaffold Vite mais recente) em vez de
configurar ESLint manualmente.
**Motivo:** zero config de parser TS, muito mais rápido, cobre as regras
que importam para este projeto (hooks, unused vars via tsc).
**Alternativas:** ESLint + typescript-eslint (mais configuração, mais lento).
**Consequência:** se faltar uma regra específica mais adiante, plugin extra
de oxlint é gratuito e local; não é bloqueio.

## ADR-002 — CSS Modules em vez de biblioteca de estilo

**Decisão:** CSS puro com tokens (`src/styles/tokens.css`) + CSS Modules por
componente.
**Motivo:** nativo no Vite, custo zero, sem runtime extra, controle total
sobre a estética dark command-center pedida na espec.
**Alternativas:** styled-components/Tailwind (dependência extra sem
necessidade clara no MVP).

## ADR-003 — Apostila CSCP como referência, não como fonte de conteúdo

**Decisão:** o material de estudo CSCP do dono do projeto não é lido linha a
linha para gerar conteúdo do produto. Fórmulas de supply chain são
implementadas a partir de conhecimento de mercado padrão.
**Motivo:** o material é copyright APICS/ASCM, uso pessoal educacional,
distribuição proibida. Um projeto de portfólio público não pode embutir
esse texto.
**Consequência:** nenhuma perda de qualidade técnica — as fórmulas do MVP
(safety stock, reorder point, fill rate, ABC) são padrão de mercado, não
propriedade intelectual da APICS.

## ADR-004 — `docs/ARCHITECTURE.md` é a espec original, versionada

**Decisão:** copiar o documento-mestre fornecido pelo dono do projeto para
dentro do repositório em vez de deixá-lo solto em Downloads.
**Motivo:** a espec é a fonte de verdade do produto; precisa estar
versionada e acompanhar o código.
