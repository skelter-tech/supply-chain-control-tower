# Status

## Marco atual: M1 — Mundo sintético

**Status: COMPLETE**

### Entregue

- PRNG seedado local (`src/simulation/random/seededRandom.ts`, mulberry32 +
  hash de seed textual): mesma seed = mesma sequência, testado.
- Entidades de domínio completas (`src/domain/entities`): Product, Store,
  DistributionCenter, Supplier, InventoryPosition, DemandProfile,
  Promotion, InboundOrder, DisruptionEvent, Region, Category.
- `FORMULA_SAFETY_STOCK_V1` e `FORMULA_ABC_CLASSIFICATION_V1`, com testes e
  entrada em `docs/FORMULAS.md` (definição, premissas, casos de borda).
- Geradores determinísticos (`src/data/generators`): rede (2 DCs, 30 lojas
  com capacityClass S/M/L ponderado), 8 fornecedores (Alfa Supply como
  fornecedor primário/dominante), 360 SKUs em 6 categorias com margem
  correlacionada por categoria, demanda por loja×SKU com cauda longa
  (poucos SKUs concentram volume), 10-25 promoções em SKUs classe A/B,
  inventário com safety stock real e mix de lojas doadoras/em risco,
  pedidos de inbound futuros, evento de disrupção do fornecedor Alfa
  Supply (atraso de 72h afetando parte do volume programado).
- `buildWorld(seed)` (`src/data/repositories/worldRepository.ts`) monta o
  mundo inteiro e valida antes de retornar.
- Validação de dados (`src/domain/validation/validateWorld.ts`, seção 44 de
  `ARCHITECTURE.md`): sem IDs órfãos, sem valor negativo, hourlyWeights
  somando ~1, reliability em [0,1], margem consistente etc.
- 22 testes cobrindo: reprodutibilidade do PRNG, as duas fórmulas,
  integridade do mundo gerado (mesma seed = mesmo dataset byte a byte,
  validação sem violação, disrupção significativa, distribuição ABC nas
  três classes, contagem de promoções).

### Gates

- lint: PASS
- test: PASS (22/22)
- build: PASS

### Bug corrigido durante o marco

`unitMargin` era calculado a partir de `unitCost`/`sellingPrice` **antes**
de arredondar para centavos, mas os campos armazenados eram os valores já
arredondados — gerava inconsistência de até alguns centavos, pego pela
própria validação de dados (seção 44). Corrigido calculando a margem a
partir dos valores já arredondados. É exatamente o tipo de erro que a
regra "todo número rastreável até dado + fórmula" existe para pegar.

### Problemas conhecidos / a refinar

- O tamanho exato da disrupção (spec sugere 100-160 SKUs afetados) está
  configurado para ficar numa faixa plausível, mas não foi calibrado com
  precisão contra os números-alvo da seção 3 da espec — isso só faz
  sentido calibrar visualmente quando M3 (exposição) estiver na tela.
  Registrado como follow-up, não bloqueia M1.

### Próximo (M2 — simulação baseline 72h)

- Motor de simulação horária (`src/simulation/engine`).
- Aplicação de chegadas de inbound e transferências por tick.
- Geração de demanda determinística por hora (mesma seed = mesma
  realização em ambos os branches de comparação, seção 21).
- Cálculo de lost sales, lost margin, KPIs de baseline "Do Nothing".
