# data

Geração e acesso a dados sintéticos. Nenhum dado real do empregador entra aqui.

- `generators/`: PRNG seedado e geradores determinísticos de rede/produto/demanda.
- `fixtures/`: dados estáticos derivados de um seed fixo.
- `seeds/`: constantes de seed (ex.: `DEMO_SUPPLIER_DELAY_001`).
- `repositories/`: interface de acesso a dados, hoje só implementação local em memória.
