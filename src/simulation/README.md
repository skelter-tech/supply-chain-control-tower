# simulation

Motor de simulação horária (72h). Determinístico e testável sem React.

- `engine/`: loop principal do tick horário.
- `demand/`, `inventory/`, `inbound/`, `transfers/`, `costs/`: submódulos por domínio de cálculo.
- `random/`: PRNG seedado compartilhado (mesma seed = mesmo resultado).
- `scenarios/`: definição de cenários (MVP: atraso de fornecedor).
