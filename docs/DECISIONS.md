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

## ADR-005 — Reposição de rotina CD→loja (M6)

**Decisão:** adicionar `buildStoreReplenishmentArrivals`, uma injeção
única de reposição na hora 24, onde cada loja recebe do CD mais próximo
até um nível-alvo, limitada ao excedente do CD (calculado já considerando
qualquer atraso de inbound da disrupção).
**Motivo:** sem isso, o motor "Do Nothing" (M2) nunca repunha loja
nenhuma em 72h — toda loja esgotava por falta de reposição geral, com ou
sem disrupção. Ao ligar a UI (M6) e ver 360/360 SKUs e 30/30 lojas "em
risco" (o catálogo inteiro), ficou óbvio que a disrupção não estava
causando o problema — só estava coincidindo com um problema estrutural do
gerador. Isso violava a prioridade #2 da espec (integridade causal, seção
48): a Control Tower precisa mostrar a CONSEQUÊNCIA da disrupção, não uma
falha genérica de modelagem.
**Consequência:** a disrupção agora tem efeito causal real e mensurável —
SKUs do fornecedor Alfa Supply têm o CD com menos excedente na hora da
reposição, logo lojas que dependem deles ficam mais expostas que as
demais. Também exigiu recalibrar o multiplicador de `onHand` inicial das
lojas em `data/generators/inventory.ts` (de `[0.4, 2.8]` para `[3, 14]`
vezes o safety stock) — sem isso, muitas lojas já esgotavam antes da
primeira reposição chegar, independente da disrupção. Resultado final:
exposição concentrada num subconjunto do catálogo em vez de 100% dele.
(Os números exatos mudaram depois na ADR-006, que removeu geração morta e
com isso deslocou a sequência do PRNG.)
**Alternativas consideradas:** (1) só recalibrar o gerador sem reposição
— rejeitada, não resolve a causa raiz, só empurra o problema; (2) modelar
reposição periódica completa (múltiplos ciclos, capacidade de handling do
CD por hora) — mais realista, mas escopo desproporcional ao MVP; ficou
registrado como possível refinamento futuro.

## ADR-006 — Remoção de campos que nenhuma tela consome

**Decisão:** cortar 9 campos de domínio que eram calculados/gerados e
nunca lidos por tela, agente ou fórmula: `Supplier.reliability`,
`InventoryPosition.inboundConfirmed`/`inboundExpectedAt`,
`Product.shelfLifeDays`, `SimulationKpis.stockoutSkuStoreCount`,
`TransferProposal.destinationPostTransferCoverageHours`, `World.regions`,
`World.categories` e a duplicata `SentinelFinding.evidenceIds`.

**Motivo:** auditoria de fidelidade de propósito. O critério aplicado foi
"este campo serve a qual das 7 telas ou a qual passo da cadeia causal?".
Nenhum destes tinha resposta. `Supplier.reliability` era o caso mais
claro: gerado, validado contra [0,1], e nunca lido — a disrupção é
determinística, então a confiabilidade não influenciava nada.

**Consequência esperada e verificada:** dois dos campos removidos
consumiam o PRNG durante a geração (`reliability` e `shelfLifeDays`).
Removê-los deslocou toda a sequência aleatória downstream — **a mesma
seed passou a produzir um mundo diferente**. O determinismo continua
intacto (mesma seed = mesmo mundo, sempre), mas os números concretos
mudaram: 116 SKUs / 29 lojas → 92 SKUs / 30 lojas. O cenário segue
saudável (18 transferências aceitas, benefício líquido positivo de
R$ 2.265). Optou-se por não recalibrar o gerador para "recuperar" os
números antigos: seria maquiagem, e a auditoria era de remoção.

**Não cortado, apesar de aparecer como não-lido:**
`AbcClassificationResult.annualizedSalesValue` e `cumulativeShare`. São os
intermediários da própria fórmula ABC e sustentam duas asserções de teste
que verificam a normalização (soma → 1) e a convenção de fronteira. Cortar
trocaria bloat por perda de verificação — mau negócio.
