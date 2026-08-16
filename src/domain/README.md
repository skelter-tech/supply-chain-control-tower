# domain

Modelos, tipos e regras de negócio puras. Sem dependência de React, sem I/O.

- `entities/`: Product, Store, DistributionCenter, Supplier, InboundOrder etc.
- `valueObjects/`: tipos imutáveis pequenos (ex.: Money, Percentage).
- `events/`: DisruptionEvent e variantes futuras.
- `metrics/`: definições de KPI (fill rate, days of supply, lost margin).
- `constraints/`: regras de negócio testáveis isoladamente (donor coverage, case pack).
