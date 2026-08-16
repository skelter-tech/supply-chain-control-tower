# SUPPLY CHAIN AUTONOMOUS CONTROL TOWER
## Master Development Specification for Claude Code

**Project status:** Phase 1 — MVP  
**Primary goal:** Build a portfolio-grade autonomous Supply Chain Control Tower that detects an operational disruption, investigates it, generates competing actions, evaluates trade-offs, selects a response, and simulates the next 72 hours — all locally and with **zero additional monetary cost**.

---

# 0. INSTRUCTION TO CLAUDE CODE

Read this document completely before changing or creating code.

Treat this file as the **master product and engineering specification**.

Your job is not merely to create a dashboard. Build an operational simulation in which an event occurs, specialized analytical agents react, alternatives are evaluated, a decision is selected, and the user can observe the consequence of acting or doing nothing.

## Non-negotiable rules

1. **ZERO-COST RULE**
   - Do not add any service, API, database, hosting dependency, telemetry service, AI API, map API, paid asset, commercial solver, or SaaS that can generate a monetary charge.
   - The application must work locally with no paid backend.
   - Do not configure Anthropic API billing or any other LLM API.
   - Existing access to Claude Code is considered a development tool supplied by the owner, not an application dependency.
   - If a desirable feature may generate a charge, do not implement the paid integration. Create an interface/adapter if useful, mark it `FUTURE_PAID_INTEGRATION`, and document it in `docs/COST_REGISTER.md`.
   - Never silently introduce a billable dependency.

2. **NO FAKE AI NUMBERS**
   - All KPIs, financial effects, inventory projections, quantities, transfer recommendations, service impacts, and simulation results must come from deterministic code or the simulation engine.
   - Narrative agents may explain calculated values, but must never invent values.
   - Every displayed number must be traceable to data + formula + execution.

3. **SYNTHETIC DATA ONLY**
   - Do not use confidential or real employer/company data.
   - All companies, stores, suppliers, products, financial values, routes, and events must be synthetic.
   - The fictional company must not resemble a real retailer by name or branding.

4. **PORTFOLIO-FIRST**
   - This is not an internal enterprise system.
   - The experience must be understandable to a director, recruiter, founder, operations leader, or supply-chain professional in approximately 2 minutes.
   - The application should create the perception:
     **“This person can build systems that understand business problems, not only interfaces.”**

5. **ENGINEERING DISCIPLINE**
   - TypeScript strict mode.
   - No `any` unless unavoidable and documented.
   - Separate domain logic from UI.
   - Simulation logic must be testable without React.
   - No business rule may exist only inside a component.
   - Build must pass before a milestone is considered complete.
   - Core formulas must have unit tests.
   - Run lint/test/build after meaningful milestones.

6. **DO NOT DEPLOY AUTOMATICALLY**
   - Build and validate locally.
   - Prepare for static deployment.
   - Do not connect accounts, publish, purchase domains, or enable third-party services without explicit owner instruction.

---

# 1. PRODUCT VISION

## One-sentence product

A browser-based autonomous Supply Chain Control Tower that sees a disruption, determines what it will affect, lets specialized decision agents challenge one another, chooses an operational response, and simulates the consequences over the next 72 hours.

## Opening experience

The first screen should be deliberately minimal.

> **Uma empresa está operando. Algo acabou de dar errado.**

Primary button:

> **ENTRAR NA CONTROL TOWER**

After entering, the system is already alive.

Example event chronology:

- 08:42 — Supplier disruption detected.
- 08:42 — Affected SKUs mapped.
- 08:43 — Demand Agent began exposure analysis.
- 08:43 — Supply Agent identified stock at alternative nodes.
- 08:44 — Logistics Agent generated feasible transfer routes.
- 08:44 — Finance Agent rejected economically irrational transfers.
- 08:45 — Red Team found service-risk weaknesses in the leading plan.
- 08:46 — Orchestrator generated revised plan.
- 08:46 — Audit Agent verified calculations.
- 08:47 — Recommended response available.

The user then sees:

> **SIMULATE THE NEXT 72 HOURS**

The result must visually compare:

- **Do Nothing**
- **Execute Recommended Plan**

The system should make consequence visible.

---

# 2. WHAT MAKES THIS PROJECT DIFFERENT

This application must NOT become:

- another BI dashboard;
- a generic chatbot;
- a static KPI page;
- eleven fake “AI personalities” producing canned text;
- a CRUD system;
- a collection of random animations;
- an interface whose numbers are hard-coded;
- a demo that requires an API key.

The distinguishing sequence is:

**EVENT → DETECTION → EXPOSURE → INVESTIGATION → ALTERNATIVES → CONFLICT → OPTIMIZATION → DECISION → SIMULATION → CONSEQUENCE → AUDIT**

Every major screen should reinforce this causal chain.

---

# 3. MVP SCOPE

Build **one scenario extremely well** before adding additional scenarios.

## MVP scenario: Supplier delay / partial delivery

Fictional company: **Aurora Retail Group**  
Sector: General merchandise retail  
Network:

- 2 Distribution Centers
- 30 Stores
- 8 Suppliers
- 300–600 synthetic SKUs
- 6 product categories
- 1 primary disruption
- 72-hour simulation horizon

The initial demonstration event:

> Supplier **Alfa Supply** reports a 72-hour delay affecting part of the scheduled inbound volume.

Recommended initial seed should produce approximately:

- 100–160 affected SKUs;
- 10–25 campaign-sensitive SKUs;
- multiple stores that will stock out under the “do nothing” scenario;
- enough alternative inventory to make reallocation possible, but not enough to solve every risk;
- at least one genuine trade-off between service level and logistics cost.

**Do not hard-code final business results.**  
Tune the synthetic dataset/seed until the simulation naturally creates an interesting decision.

Use a fixed demo seed such as:

`DEMO_SUPPLIER_DELAY_001`

This allows reproducible screenshots, tests, and presentations.

---

# 4. PRODUCT NARRATIVE

The user should experience five stages.

## Stage 1 — Something happened

The Control Tower receives a disruption event.

Show:

- timestamp;
- supplier;
- expected inbound;
- revised inbound;
- delay;
- locations/products potentially affected;
- confidence/severity classification.

## Stage 2 — What will happen if we do nothing?

The engine calculates:

- projected stockouts;
- stores at risk;
- SKU-store combinations at risk;
- estimated lost sales;
- gross margin at risk;
- service level impact;
- campaign exposure;
- days of supply;
- time-to-stockout.

The UI must clearly separate:

**CURRENT STATE** from **PROJECTED STATE**.

## Stage 3 — Agents investigate and disagree

Each analytical agent receives a defined responsibility.

They do not produce arbitrary prose. They consume structured engine outputs and return structured findings/proposals.

## Stage 4 — A plan is selected

The Orchestrator evaluates feasible actions under constraints and produces a recommended response.

## Stage 5 — Consequences are simulated

The user selects:

- Do Nothing
- Recommended Plan

Then sees the next 72 hours evolve.

---

# 5. TECHNICAL ARCHITECTURE — ZERO COST

## Required stack

Prefer:

- **React**
- **TypeScript**
- **Vite**
- **CSS Modules or plain structured CSS with design tokens**
- **Recharts** only where it materially improves data visualization
- **Vitest**
- **React Testing Library**
- **Playwright** for a small number of high-value end-to-end tests
- Browser **Web Worker** for heavier simulation if necessary

Use `npm` unless the existing repository already has another package manager.

## Architecture rule

The MVP must be a **static client-side application**.

No required backend.

No required database server.

No AI API.

No authentication service.

No cloud function.

No telemetry.

No paid map.

No remote state.

## Storage

Use:

- static synthetic JSON/TypeScript fixtures;
- application state in memory;
- `localStorage` only for lightweight preferences/session state if useful;
- downloadable JSON for scenario/result export if implemented.

Do not introduce Firebase, Supabase, MongoDB Atlas, AWS, Azure, GCP, paid Redis, hosted PostgreSQL, or equivalent.

## Optional future adapters

Interfaces may be designed for future:

- REST data source;
- ERP connector;
- WMS connector;
- TMS connector;
- database;
- LLM reasoning provider;
- MCP integration.

But MVP implementations must be local mocks/adapters.

---

# 6. REPOSITORY STRUCTURE

Target structure:

```text
/
├─ public/
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  ├─ routes.ts
│  │  └─ providers/
│  │
│  ├─ domain/
│  │  ├─ entities/
│  │  ├─ valueObjects/
│  │  ├─ events/
│  │  ├─ metrics/
│  │  └─ constraints/
│  │
│  ├─ data/
│  │  ├─ generators/
│  │  ├─ fixtures/
│  │  ├─ seeds/
│  │  └─ repositories/
│  │
│  ├─ simulation/
│  │  ├─ engine/
│  │  ├─ demand/
│  │  ├─ inventory/
│  │  ├─ inbound/
│  │  ├─ transfers/
│  │  ├─ costs/
│  │  ├─ random/
│  │  └─ scenarios/
│  │
│  ├─ optimization/
│  │  ├─ allocation/
│  │  ├─ scoring/
│  │  └─ constraints/
│  │
│  ├─ agents/
│  │  ├─ sentinel/
│  │  ├─ demand/
│  │  ├─ supply/
│  │  ├─ logistics/
│  │  ├─ finance/
│  │  ├─ redTeam/
│  │  ├─ orchestrator/
│  │  └─ audit/
│  │
│  ├─ decision/
│  │  ├─ proposals/
│  │  ├─ evaluation/
│  │  └─ recommendation/
│  │
│  ├─ features/
│  │  ├─ landing/
│  │  ├─ controlTower/
│  │  ├─ liveFeed/
│  │  ├─ network/
│  │  ├─ exposure/
│  │  ├─ decisionRoom/
│  │  ├─ simulation/
│  │  └─ auditTrail/
│  │
│  ├─ components/
│  │  ├─ ui/
│  │  ├─ charts/
│  │  └─ business/
│  │
│  ├─ hooks/
│  ├─ workers/
│  ├─ styles/
│  ├─ utils/
│  └─ test/
│
├─ docs/
│  ├─ ARCHITECTURE.md
│  ├─ BUSINESS_RULES.md
│  ├─ FORMULAS.md
│  ├─ COST_REGISTER.md
│  ├─ DECISIONS.md
│  ├─ BACKLOG.md
│  └─ STATUS.md
│
├─ .claude/
│  └─ agents/
│
├─ CLAUDE.md
├─ package.json
└─ README.md
```

Adjust only when there is a clear engineering reason.

---

# 7. CORE DOMAIN MODEL

Create explicit TypeScript models.

## Product

Minimum fields:

```ts
type Product = {
  sku: string;
  description: string;
  categoryId: string;
  supplierId: string;
  unitCost: number;
  sellingPrice: number;
  unitMargin: number;
  casePack: number;
  shelfLifeDays?: number;
};
```

## Store

```ts
type Store = {
  id: string;
  name: string;
  regionId: string;
  nodeType: "STORE";
  capacityClass: "S" | "M" | "L";
  x: number;
  y: number;
};
```

## Distribution Center

```ts
type DistributionCenter = {
  id: string;
  name: string;
  regionId: string;
  nodeType: "DC";
  throughputCapacityUnitsPerHour: number;
  x: number;
  y: number;
};
```

## Supplier

```ts
type Supplier = {
  id: string;
  name: string;
  reliability: number;
  defaultLeadTimeHours: number;
};
```

## Inventory Position

```ts
type InventoryPosition = {
  nodeId: string;
  sku: string;
  onHand: number;
  reserved: number;
  safetyStock: number;
  inboundConfirmed: number;
  inboundExpectedAt?: string;
};
```

## Demand Profile

```ts
type DemandProfile = {
  nodeId: string;
  sku: string;
  avgDailyDemand: number;
  demandStdDev: number;
  hourlyWeights: number[];
  weekdayFactors: number[];
  promoMultiplier?: number;
};
```

## Promotion

```ts
type Promotion = {
  id: string;
  sku: string;
  storeIds: string[];
  startsAt: string;
  endsAt: string;
  expectedDemandMultiplier: number;
};
```

## Inbound Order

```ts
type InboundOrder = {
  id: string;
  supplierId: string;
  destinationNodeId: string;
  sku: string;
  expectedUnits: number;
  confirmedUnits: number;
  expectedAt: string;
  status: "PLANNED" | "CONFIRMED" | "DELAYED" | "PARTIAL" | "CANCELLED";
};
```

## Disruption Event

```ts
type DisruptionEvent = {
  id: string;
  eventType: "SUPPLIER_DELAY";
  occurredAt: string;
  supplierId: string;
  delayHours: number;
  impactedInboundIds: string[];
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
};
```

## Transfer Proposal

```ts
type TransferProposal = {
  id: string;
  sku: string;
  sourceNodeId: string;
  destinationNodeId: string;
  units: number;
  distanceEquivalent: number;
  transportCost: number;
  handlingCost: number;
  expectedAvoidedLostSales: number;
  expectedMarginPreserved: number;
  sourcePostTransferCoverageHours: number;
  destinationPostTransferCoverageHours: number;
  feasible: boolean;
  rejectionReasons: string[];
};
```

All money calculations should use integer cents internally when practical.

---

# 8. SYNTHETIC DATA GENERATOR

Do not hand-author hundreds of disconnected records.

Create a deterministic data generator.

## Requirements

Given a seed, the generator must always create the same:

- products;
- network;
- inventory;
- demand;
- inbound orders;
- promotions;
- supplier parameters;
- disruption.

Build a tiny seeded PRNG internally or use a zero-cost, permissively licensed package only if truly necessary.

Prefer implementing the small seeded RNG internally.

## Dataset realism

Generate correlations.

Examples:

- high-volume stores carry more stock;
- A-class SKUs have higher demand;
- promotional products have elevated demand;
- unit margins differ by category;
- some stores are natural donors;
- some inventory is unavailable because of reservation/safety stock;
- transport costs rise with distance;
- DCs have capacity constraints;
- supplier reliability differs.

Avoid obviously random/unrealistic data.

## ABC classification

Classify synthetic items by annualized sales value:

`annualized_sales_value = avg_daily_units × 365 × selling_price`

Target approximate distribution:

- A: top ~70–80% sales value;
- B: next ~15–20%;
- C: remainder.

Use cumulative contribution rather than hard-coded SKU percentages.

---

# 9. CORE SUPPLY CHAIN CALCULATIONS

Every formula must be implemented in pure functions and documented in `docs/FORMULAS.md`.

## Available inventory

```text
available_inventory =
on_hand
- reserved
```

## Net projected inventory at time t

```text
projected_inventory(t) =
initial_available_inventory
+ confirmed_inbound_until(t)
+ approved_transfer_in_until(t)
- transfer_out_until(t)
- cumulative_demand_until(t)
```

## Days of supply

```text
days_of_supply =
available_inventory / average_daily_demand
```

Protect against division by zero.

## Time to stockout

Use projected hourly inventory.

Return the first simulation hour where inventory becomes zero while unmet demand exists.

## Lost sales units

At each time bucket:

```text
lost_sales_units =
max(0, demand_units - inventory_available_to_serve)
```

## Lost revenue

```text
lost_revenue =
lost_sales_units × selling_price
```

## Lost gross margin

```text
lost_gross_margin =
lost_sales_units × unit_margin
```

where:

```text
unit_margin =
selling_price - unit_cost
```

## Safety stock

For synthetic baseline planning:

```text
safety_stock =
z × demand_std_dev × sqrt(lead_time_days)
```

Default `z` may represent a configurable target service level.

Document the chosen default.

## Reorder point

```text
reorder_point =
average_demand_during_lead_time
+ safety_stock
```

## Transfer economic benefit

```text
net_transfer_benefit =
expected_margin_preserved
- transport_cost
- handling_cost
- estimated_source_risk_cost
```

A transfer with negative net benefit should normally be rejected unless a defined strategic service constraint overrides it.

## Service-risk score

Create an explainable 0–100 score using normalized inputs such as:

- probability/time proximity of stockout;
- ABC class;
- promotional exposure;
- projected lost margin;
- number of stores affected;
- lack of substitute inventory.

Do not present the score as a statistical probability unless it truly is one.

Name it **Operational Risk Score**, not “probability”.

Document weights.

---

# 10. DEMAND SIMULATION

The 72-hour simulator should run in hourly buckets.

## MVP model

For each store/SKU/hour:

1. Calculate base hourly expected demand.
2. Apply:
   - weekday factor;
   - hour-of-day factor;
   - promotion multiplier if active.
3. Generate demand.

For deterministic comparison, scenarios with the same seed must use the same demand realization.

This is essential:

**Do Nothing and Recommended Plan must see identical underlying demand.**

Only operational decisions may differ.

## Stochastic implementation

A simple Poisson-style demand sampler is acceptable for unit demand where appropriate.

For large expected volume, a normal approximation may be used.

The implementation must:

- be seedable;
- be reproducible;
- avoid negative demand;
- be tested.

## Optional Monte Carlo

If performance remains acceptable, add an analysis mode that runs 100–500 local replications to estimate distributions for:

- lost sales;
- stockout count;
- gross margin preserved.

This is optional after MVP.

Do not delay MVP for Monte Carlo.

---

# 11. INVENTORY SIMULATION ENGINE

For each hourly tick:

1. Apply inbound arrivals due at that hour.
2. Apply transfer arrivals.
3. Generate demand.
4. Fulfill demand from available inventory.
5. Record lost sales.
6. Update inventory.
7. Detect stockouts.
8. Calculate operational metrics.
9. Append audit event.

No inventory may become negative.

Unserved demand becomes lost sales in MVP.

Do not backorder unless a future scenario explicitly introduces it.

---

# 12. LOGISTICS / TRANSFER MODEL

The recommended response should be able to move inventory between nodes.

## Constraints

A donor node cannot transfer inventory below:

```text
max(
  safety_stock,
  minimum_donor_coverage_requirement
)
```

Example:

- donor minimum post-transfer coverage: 24 hours;
- configurable.

Transfers must obey:

- available inventory;
- case-pack rounding where relevant;
- transport capacity;
- source protection;
- destination need;
- arrival lead time;
- handling capacity;
- economic rationality.

## Transfer time

Use synthetic network distance or a direct travel-time matrix.

No external maps API.

## Transfer cost

Create a transparent cost model:

```text
transfer_cost =
fixed_dispatch_cost
+ distance_component
+ unit_handling_cost × units
```

Use fictional but internally consistent parameters.

Display them in the audit/explanation panel.

---

# 13. OPTIMIZATION APPROACH

Do not use a commercial solver.

## MVP

Implement an explainable allocation heuristic or min-cost flow approach.

Preferred conceptual order:

1. Calculate recipient shortages over the horizon.
2. Rank recipient needs by urgency/value.
3. Calculate donor surplus after protection constraints.
4. Build feasible donor-recipient pairs.
5. Estimate economic/service benefit.
6. Allocate units while respecting constraints.
7. Recalculate source and destination exposure.
8. Reject movements with negative/insufficient benefit.
9. Re-run until no material feasible improvement remains.

If a min-cost flow implementation is feasible without unnecessary complexity, prefer it because it creates a stronger engineering demonstration.

But:

**Correct, tested, explainable heuristic > fragile mathematical sophistication.**

## Objective

The recommendation should balance:

- lost margin avoided;
- service level;
- stockout severity;
- transfer cost;
- donor risk;
- capacity constraints.

Keep the objective function visible and documented.

---

# 14. ANALYTICAL AGENTS

These are production application modules, not remote LLM calls.

Each agent:

- receives a typed input;
- runs domain logic;
- returns structured findings;
- may generate narrative from templates;
- may not fabricate metrics.

## Agent 1 — Sentinel

Purpose:

- detect disruption;
- classify severity;
- map impacted inbound;
- create initial alert.

Output:

```ts
type SentinelFinding = {
  impactedSkus: string[];
  impactedNodes: string[];
  earliestRiskAt?: string;
  riskScore: number;
  summary: string;
  evidenceIds: string[];
};
```

## Agent 2 — Demand Intelligence

Purpose:

- identify demand exposure;
- detect promotions;
- estimate time-to-stockout;
- prioritize critical SKU-store combinations.

Must explicitly distinguish:

- baseline demand;
- promotional uplift;
- stochastic realization.

## Agent 3 — Supply

Purpose:

- identify alternative inventory;
- donor nodes;
- inbound alternatives;
- supply constraints;
- safety stock constraints.

## Agent 4 — Logistics

Purpose:

- create feasible transfers;
- estimate lead time;
- transport/handling cost;
- capacity conflicts.

## Agent 5 — Finance

Purpose:

- evaluate transfer economics;
- estimate lost margin avoided;
- reject actions whose cost exceeds benefit where no strategic override exists.

Finance must be capable of rejecting Logistics recommendations.

This conflict is desirable.

## Agent 6 — Red Team

Purpose:

Actively challenge the current leading plan.

Look for:

- donor-store stockout created by transfer;
- underestimated promotion;
- capacity breach;
- low economic benefit;
- excessive dependence on one assumption;
- service-risk concentration;
- misleading KPI improvement.

The Red Team must produce at least one meaningful objection when a legitimate one exists.

Do not create fake disagreement merely for theatrics.

## Agent 7 — Orchestrator

Purpose:

- combine proposals;
- apply constraints;
- revise rejected plans;
- select recommended action set.

Output must include:

- accepted actions;
- rejected actions;
- rationale;
- expected outcome;
- assumptions;
- unresolved risks.

## Agent 8 — Audit

Purpose:

Verify:

- displayed values correspond to engine outputs;
- arithmetic consistency;
- action feasibility;
- no inventory violation;
- no capacity violation;
- recommendation provenance.

If audit fails, the recommendation must not show **VERIFIED**.

---

# 15. AGENT COMMUNICATION CONTRACT

Agents should exchange structured data, not arbitrary prose.

Suggested structure:

```ts
type AgentMessage<T> = {
  id: string;
  agentId: string;
  timestamp: string;
  type: "FINDING" | "PROPOSAL" | "OBJECTION" | "REJECTION" | "APPROVAL" | "AUDIT";
  severity?: "INFO" | "WARNING" | "CRITICAL";
  payload: T;
  evidenceIds: string[];
};
```

Narrative shown in UI should be derived from these structures.

The user should be able to open a message and see:

- what data produced it;
- what formula/rule was used;
- what assumption was applied.

---

# 16. DECISION ROOM

This is the intellectual centerpiece of the product.

It should show a chronological, inspectable negotiation.

Example:

**Logistics Agent**
> 42 inter-node movements can prevent projected stockouts.

**Finance Agent**
> Rejected 13 movements: projected logistics cost exceeds gross margin preserved.

**Supply Agent**
> 4 rejected movements affect A-class promotional SKUs and require service-level review.

**Red Team**
> The leading plan depletes donor coverage below the protection threshold in 3 locations.

**Orchestrator**
> Reallocated volume using DC-02 as primary donor and retained safety stock at stores.

Every sentence with a number must reference computed data.

---

# 17. USER ACTIONS

MVP actions:

- Enter Control Tower
- Pause/resume live event timeline
- Inspect disruption
- Inspect affected SKUs/stores
- Filter by severity/category/ABC class
- Open agent finding
- Inspect recommended transfers
- Compare rejected and accepted actions
- Run **Do Nothing**
- Run **Recommended Plan**
- Compare results
- Inspect audit trail
- Restart scenario

Optional:

- change one or two operational parameters;
- rerun scenario.

Do not add generic user management, profiles, notifications, admin pages, or enterprise CRUD.

---

# 18. MAIN SCREENS

## 18.1 Landing

Minimal.

Message:

> Uma empresa está operando.  
> **Algo acabou de dar errado.**

Primary CTA.

Subtle animated operational background is acceptable.

No generic marketing hero copy.

## 18.2 Live Control Tower

Structure:

- top operational metrics;
- network visualization;
- current alert;
- live agent/event feed;
- exposure summary;
- primary action.

## 18.3 Exposure

Show:

- affected SKU-store pairs;
- projected time-to-stockout;
- ABC class;
- promotion exposure;
- margin at risk;
- operational risk score.

## 18.4 Network

Use custom SVG/network layout.

Show:

- DCs;
- stores;
- supplier;
- disrupted inbound;
- proposed transfers.

No paid geographic map is necessary.

Animated flow lines should be used sparingly and meaningfully.

## 18.5 Decision Room

Show agent reasoning chronology and decision evolution.

## 18.6 Simulation

Primary comparison view:

**DO NOTHING** vs **RECOMMENDED PLAN**

Metrics:

- lost sales;
- lost gross margin;
- stores with stockout;
- SKU-store stockout events;
- service level;
- transfer cost;
- net economic benefit;
- inventory moved.

Include an hourly timeline.

## 18.7 Audit Trail

Expose:

- event;
- data inputs;
- calculations;
- proposals;
- objections;
- final decision;
- action IDs;
- formula versions;
- simulation seed.

This is essential for credibility.

---

# 19. KEY KPIs

Implement only metrics that serve the story.

## Required

- Stores at risk
- SKU-store combinations at risk
- Projected stockout events
- Lost sales units
- Lost revenue
- Lost gross margin
- Service/fill rate
- Transfer cost
- Gross margin preserved
- Net economic benefit
- Inventory units reallocated
- Operational Risk Score
- Earliest projected stockout
- Average/median coverage where useful

## Optional

- OTIF supplier impact
- OFR
- DC throughput utilization
- inventory days of supply

Definitions must be explicit.

Do not use acronyms without tooltip/explanation.

---

# 20. KPI DEFINITIONS

## Fill rate

For MVP:

```text
fill_rate =
fulfilled_demand_units / total_demand_units
```

## Stockout event

A SKU-store-hour where:

- demand exists;
- available inventory is zero;
- at least one unit of demand is unserved.

Also aggregate unique SKU-store stockouts separately.

Do not mix the two measures.

## Margin preserved

```text
margin_preserved =
lost_gross_margin_do_nothing
- lost_gross_margin_recommended_plan
```

## Net economic benefit

```text
net_economic_benefit =
margin_preserved
- incremental_transfer_and_handling_cost
```

If other costs are introduced, update definition and documentation.

---

# 21. SCENARIO COMPARISON INTEGRITY

This rule is critical.

Both scenario branches must start from:

- exactly the same inventory state;
- exactly the same inbound state;
- exactly the same disruption;
- exactly the same demand realization;
- exactly the same time horizon.

Only the selected interventions differ.

Create tests that fail if branch inputs drift.

---

# 22. EXPLAINABILITY

Create three types of tags:

- **DATA** — directly from synthetic input/state;
- **CALCULATED** — deterministic formula result;
- **ASSUMPTION** — model parameter or business rule.

Optional fourth tag:

- **SIMULATED** — output from time-step simulation.

Every recommendation should expose its assumptions.

Example:

> Transfer 120 units from Store 07 to Store 14.

Reason panel:

- Destination stockout in 9h — CALCULATED
- Product class A — DATA/CALCULATED
- Promo multiplier 1.45× — ASSUMPTION/DATA
- Source retains 31h coverage — CALCULATED
- Estimated margin preserved R$ X — CALCULATED
- Transfer cost R$ Y — CALCULATED
- Net benefit R$ Z — CALCULATED

---

# 23. UI / VISUAL DIRECTION

## General

Professional operational command-center aesthetic.

Prefer:

- dark interface;
- restrained typography;
- high information density without clutter;
- soft depth;
- high-quality micro-interactions;
- meaningful motion;
- excellent spacing;
- strong hierarchy.

Avoid:

- excessive neon;
- “hacker terminal” cliché;
- giant gradients;
- gratuitous glassmorphism;
- generic AI sparkles;
- cartoon robots;
- fake 3D that harms readability.

## Visual hierarchy

The eye should naturally move:

1. event;
2. operational consequence;
3. agent response;
4. decision;
5. simulation result.

## Color semantics

Define semantic tokens, not hard-coded colors throughout components:

- neutral;
- info;
- warning;
- critical;
- positive;
- action;
- muted.

Use accessible contrast.

## Motion

Animations must communicate:

- data propagation;
- transfer movement;
- time progression;
- risk emergence;
- decision transition.

Respect `prefers-reduced-motion`.

---

# 24. LIVE FEED BEHAVIOR

Do not make the user wait real minutes.

Create an accelerated staged sequence.

Example:

- 0.0s — disruption
- 0.8s — sentinel
- 1.6s — demand
- 2.3s — supply
- 3.0s — logistics
- 3.8s — finance
- 4.6s — red team
- 5.5s — orchestrator
- 6.3s — audit
- 7.0s — recommendation ready

Allow:

- pause;
- skip;
- replay.

After first run, state remains fully inspectable.

Animations must not alter calculation order or results.

---

# 25. SIMULATION VISUALIZATION

The next-72-hours simulation should visibly move through time.

Recommended presentation:

- hour counter;
- system inventory curve;
- stockout count curve;
- service-level trend;
- margin loss accumulation;
- map/network flow;
- events appearing on timeline.

Provide a speed control:

- 1×
- 4×
- Instant

The user must not need to watch all 72 hours.

---

# 26. DECISION QUALITY RULES

The system must reject actions for real reasons.

Possible rejection codes:

```ts
type RejectionCode =
  | "INSUFFICIENT_DONOR_STOCK"
  | "DONOR_COVERAGE_BREACH"
  | "NEGATIVE_NET_BENEFIT"
  | "CAPACITY_EXCEEDED"
  | "ARRIVES_TOO_LATE"
  | "CASE_PACK_CONSTRAINT"
  | "LOW_PRIORITY"
  | "DUPLICATE_ACTION";
```

A rejected proposal must show the code + human-readable reason.

---

# 27. BUSINESS ASSUMPTIONS PANEL

Create an inspectable model-settings panel.

Show at least:

- service-level target;
- safety-stock z factor;
- donor minimum coverage;
- transfer fixed cost;
- distance cost;
- handling cost/unit;
- simulation horizon;
- disruption delay;
- demand seed.

These settings establish credibility.

Do not hide assumptions.

---

# 28. AUDIT / PROVENANCE MODEL

Create unique IDs for:

- data records;
- events;
- findings;
- proposals;
- calculations;
- decisions;
- simulation runs.

A decision should be traceable backwards.

Suggested:

```ts
type AuditRecord = {
  id: string;
  occurredAt: string;
  actor: string;
  action: string;
  inputRefs: string[];
  outputRefs: string[];
  formulaId?: string;
  metadata?: Record<string, string | number | boolean>;
};
```

Create formula identifiers such as:

- `FORMULA_FILL_RATE_V1`
- `FORMULA_NET_BENEFIT_V1`
- `FORMULA_SAFETY_STOCK_V1`

---

# 29. PERFORMANCE TARGETS

Desktop-first MVP.

Targets on a normal modern desktop:

- initial page usable quickly;
- live analysis under a few seconds for default dataset;
- 72-hour simulation should feel near-instant in instant mode;
- no browser freeze;
- large computations moved to Web Worker if necessary.

Do not optimize prematurely.

Measure first.

---

# 30. ACCESSIBILITY

At minimum:

- keyboard-accessible controls;
- semantic HTML;
- visible focus state;
- tooltips not essential for understanding;
- no color-only meaning;
- sufficient contrast;
- reduced-motion support;
- tables accessible to screen readers where practical.

---

# 31. TESTING STRATEGY

## Unit tests

Mandatory for:

- seeded RNG reproducibility;
- safety stock;
- coverage;
- time-to-stockout;
- lost sales;
- lost margin;
- transfer cost;
- donor constraints;
- net benefit;
- case-pack rounding;
- inventory conservation;
- scenario cloning;
- identical demand realization across scenario branches.

## Invariant tests

These are important.

Assert:

- inventory never negative;
- transferred units never exceed source surplus;
- simulation demand is identical for both comparison branches;
- transfer arrivals cannot occur before departure;
- audit-reported values equal engine values;
- recommended plan obeys all hard constraints.

## Integration tests

At least:

1. load seed;
2. inject disruption;
3. run agents;
4. generate recommendation;
5. audit recommendation;
6. simulate do-nothing;
7. simulate recommended plan;
8. compare results.

## E2E

High-value flows only:

- landing → control tower;
- inspect alert;
- reach recommendation;
- simulate comparison;
- inspect audit.

---

# 32. QUALITY GATES

A milestone is complete only when:

```bash
npm run lint
npm run test
npm run build
```

all pass.

If Playwright exists:

```bash
npm run test:e2e
```

must pass before release candidate.

Do not hide failing tests.

---

# 33. CLAUDE CODE DEVELOPMENT WORKFLOW

Use Claude Code to develop in small verified increments.

## Create project-level CLAUDE.md

Claude Code should create `CLAUDE.md` from the core rules in this specification.

It should include:

- zero-cost rule;
- architecture rules;
- commands;
- domain invariants;
- naming conventions;
- current milestone;
- requirement to update docs.

## Suggested development subagents

Create project subagents under `.claude/agents/` only when useful.

Suggested roles:

### `architecture-reviewer`
Checks:
- boundaries;
- dependencies;
- type safety;
- maintainability.

### `supply-chain-domain`
Checks:
- formulas;
- terminology;
- business plausibility;
- inventory/service logic.

### `simulation-reviewer`
Checks:
- reproducibility;
- conservation;
- timestep logic;
- comparison integrity.

### `frontend-reviewer`
Checks:
- information hierarchy;
- interaction;
- accessibility;
- responsiveness.

### `qa-auditor`
Runs:
- tests;
- invariants;
- edge cases;
- build validation.

### `cost-guardian`
Checks:
- new dependencies;
- remote services;
- paid APIs;
- environment variables;
- billing risks.

The `cost-guardian` should explicitly block any architecture change that violates the zero-cost rule.

## Hooks

Hooks may be used during development for safe automation such as:

- formatting after edits;
- linting relevant files;
- blocking accidental secret files;
- blocking known dangerous/deployment commands.

Do not make hooks so aggressive that they prevent normal work.

## MCP

MCP is **not required for MVP**.

Do not connect external services merely because MCP exists.

Future connectors can be documented as architecture extension points.

---

# 34. DOCUMENTATION FILES TO MAINTAIN

## `docs/STATUS.md`

Keep:

- current milestone;
- completed items;
- failing items;
- next executable tasks.

## `docs/BACKLOG.md`

Separate:

- MVP;
- post-MVP;
- experiments;
- future integrations.

## `docs/DECISIONS.md`

Use short ADR-style records:

- decision;
- reason;
- alternatives;
- consequences.

## `docs/COST_REGISTER.md`

Every external dependency/service considered must be classified:

- FREE_LOCAL
- FREE_OPEN_SOURCE
- EXISTING_OWNER_TOOL
- POTENTIALLY_BILLABLE
- REJECTED_COST

Any `POTENTIALLY_BILLABLE` capability remains disabled.

## `docs/FORMULAS.md`

For every KPI/formula:

- name;
- definition;
- units;
- assumptions;
- edge cases;
- implementation reference.

## `docs/BUSINESS_RULES.md`

Document operational rules separately from formulas.

---

# 35. COST REGISTER — INITIAL

Start with:

| Component | Classification | Allowed MVP? | Notes |
|---|---|---:|---|
| Claude Code development access | EXISTING_OWNER_TOOL | Yes | Do not configure API billing |
| React | FREE_OPEN_SOURCE | Yes | Client-side |
| TypeScript | FREE_OPEN_SOURCE | Yes | |
| Vite | FREE_OPEN_SOURCE | Yes | |
| Vitest | FREE_OPEN_SOURCE | Yes | |
| React Testing Library | FREE_OPEN_SOURCE | Yes | |
| Playwright | FREE_OPEN_SOURCE | Yes | Local testing |
| Recharts | FREE_OPEN_SOURCE | Yes | Optional |
| Browser Web Worker | FREE_LOCAL | Yes | |
| localStorage | FREE_LOCAL | Yes | |
| Synthetic fixtures | FREE_LOCAL | Yes | |
| Anthropic API | POTENTIALLY_BILLABLE | No | Future only |
| OpenAI API | POTENTIALLY_BILLABLE | No | Future only |
| Hosted database | POTENTIALLY_BILLABLE | No | Not needed |
| Paid map API | POTENTIALLY_BILLABLE | No | Use SVG network |
| Paid optimization solver | POTENTIALLY_BILLABLE | No | Implement locally |
| Analytics/telemetry SaaS | POTENTIALLY_BILLABLE | No | Not needed |

Verify dependency licensing before final release.

---

# 36. MILESTONES

## M0 — Repository + foundations

Deliver:

- Vite/React/TypeScript app;
- strict TS;
- lint;
- tests;
- design tokens;
- basic routing;
- docs structure;
- CLAUDE.md;
- cost register.

Acceptance:

- local startup works;
- test/build passes;
- no external service dependency.

## M1 — Synthetic supply chain world

Deliver:

- seeded network;
- products;
- suppliers;
- stores;
- DCs;
- inventory;
- demand profiles;
- inbound orders;
- promotions;
- scenario event.

Acceptance:

- same seed produces identical dataset;
- domain validation passes;
- meaningful disruption exists.

## M2 — Baseline 72h simulation

Deliver:

- hourly engine;
- demand;
- inbound;
- inventory depletion;
- lost sales;
- KPI calculation.

Acceptance:

- no negative inventory;
- seed reproducible;
- do-nothing result generated.

## M3 — Exposure engine

Deliver:

- impacted SKUs;
- impacted nodes;
- time-to-stockout;
- margin at risk;
- risk scoring;
- promotion awareness.

Acceptance:

- exposure explains the disruption before mitigation.

## M4 — Transfer optimization

Deliver:

- donor surplus;
- feasible pairs;
- transfer cost;
- constraints;
- action selection.

Acceptance:

- recommended movements are feasible and auditable.

## M5 — Analytical agents

Deliver:

- Sentinel;
- Demand;
- Supply;
- Logistics;
- Finance;
- Red Team;
- Orchestrator;
- Audit.

Acceptance:

- structured messages;
- genuine rejection/conflict;
- no fabricated metrics.

## M6 — Control Tower UX

Deliver:

- landing;
- live feed;
- KPI header;
- network;
- exposure;
- decision room.

Acceptance:

- story understood without documentation.

## M7 — Scenario comparison

Deliver:

- Do Nothing;
- Recommended Plan;
- 72h animated/instant simulation;
- comparison KPIs.

Acceptance:

- identical underlying demand;
- plan changes operational results;
- comparison is numerically correct.

## M8 — Audit and polish

Deliver:

- audit trail;
- assumption panel;
- accessible tooltips;
- loading/error states;
- responsive desktop;
- performance review;
- high-value E2E tests.

Acceptance:

- portfolio release candidate.

---

# 37. MVP DEFINITION OF DONE

The MVP is done when a viewer can:

1. open the app;
2. see a real disruption event;
3. understand what is at risk;
4. observe multiple analytical agents evaluating it;
5. see at least one proposal challenged or rejected;
6. inspect the selected response;
7. simulate 72 hours with no intervention;
8. simulate 72 hours with the recommendation;
9. compare operational and financial consequences;
10. trace the final decision back to data and formulas;
11. do all of this without any paid runtime service.

---

# 38. DEMO SCRIPT

The experience should support this 90–120 second presentation.

## 0–15 seconds

> “This is a synthetic retail network operating normally. A supplier has just reported a disruption.”

## 15–35 seconds

> “The system maps which SKUs and stores are exposed and calculates when stockouts will begin if nothing changes.”

## 35–60 seconds

> “Specialized agents evaluate demand, inventory, logistics and financial trade-offs. They are allowed to reject each other’s proposals.”

## 60–80 seconds

> “The Red Team challenges the leading response and the Orchestrator revises it. Every number comes from the simulation engine.”

## 80–105 seconds

> “Now we run the same next 72 hours twice: doing nothing and executing the recommended plan.”

## 105–120 seconds

> “The difference is the economic and service consequence of the decision, with the full audit trail available.”

The product must support this story without requiring manual explanation of the interface.

---

# 39. FUTURE BACKLOG — DO NOT BUILD YET

After MVP only.

## Scenario 2 — Promotion demand spike

Promotion performs far above forecast.

Agents must decide:

- reallocation;
- replenishment prioritization;
- promo continuation;
- service vs margin.

## Scenario 3 — DC capacity constraint

Demand exists and inventory exists, but throughput becomes the bottleneck.

## Scenario 4 — Regional disruption

Weather/transport event blocks one route/node.

Use synthetic event data. No paid weather API.

## Scenario 5 — Multi-echelon policy tuning

Compare:

- safety stock policy;
- reorder point;
- centralization;
- service level.

## Scenario 6 — Human-in-the-loop

Allow user to override recommendation and compare their decision against the autonomous plan.

## Scenario 7 — Upload your own CSV

Local-only ingestion.

No upload to server.

Potentially use an in-browser query engine only after MVP.

## Scenario 8 — Real AI reasoning

Future optional adapter.

Requirements before implementation:

- owner approval;
- explicit cost model;
- secure server-side secret handling;
- token budget;
- spend limits;
- fallback behavior;
- clear separation between calculated data and LLM narrative.

Never expose API secrets in browser code.

---

# 40. FUTURE MULTI-AGENT AI ARCHITECTURE

Do not implement in MVP.

Design interfaces so deterministic agents could later be replaced or augmented by LLM-backed reasoning.

Example:

```ts
interface AnalyticalAgent<I, O> {
  id: string;
  analyze(input: I, context: DecisionContext): Promise<O>;
}
```

MVP:

```text
DeterministicAgentImplementation
```

Future:

```text
LLMBackedAgentImplementation
```

The simulation/optimization engine remains the source of numerical truth in both cases.

An LLM should never become the accounting engine.

---

# 41. SECURITY / PRIVACY

MVP:

- no authentication;
- no personal data;
- no confidential data;
- no backend;
- no secrets;
- no tracking;
- no external upload.

If adding file import later:

- process locally;
- explain that data remains in browser;
- validate file size/type;
- sanitize displayed strings.

Never use `dangerouslySetInnerHTML` with untrusted content.

---

# 42. ERROR STATES

The app must handle:

- invalid scenario;
- no donor inventory;
- no economically viable transfer;
- all actions rejected;
- audit failure;
- simulation failure;
- zero demand;
- zero margin;
- inbound after horizon;
- campaign outside horizon.

If no mitigation is economically/operationally feasible, the correct answer may be:

> **No viable intervention found.**

Do not force a recommendation.

That outcome increases credibility.

---

# 43. EDGE CASES

Tests should cover:

- donor and recipient same node;
- source goes below zero;
- transfer arrives after stockout;
- transfer arrives after 72h horizon;
- cost greater than preserved margin;
- SKU with zero demand;
- SKU with zero safety stock;
- huge promo multiplier;
- supplier affects no active inbound;
- all inventory centralized at DC;
- case pack larger than required shortage;
- multiple recipient stores competing for limited donor inventory.

---

# 44. DATA QUALITY / VALIDATION

Create validation on generated data.

Check:

- selling price >= 0;
- unit cost >= 0;
- on-hand >= 0;
- reserved >= 0;
- safety stock >= 0;
- no orphan IDs;
- hourly weights sum approximately to 1;
- weekday factors sane;
- supplier reliability in [0,1];
- case pack >= 1;
- margins consistent.

Fail fast during development if invalid.

---

# 45. OBSERVABILITY WITHOUT TELEMETRY

Create a local developer diagnostics panel in development mode.

Show:

- simulation seed;
- run ID;
- compute time;
- number of entities;
- number of agent messages;
- number of proposed/accepted/rejected actions;
- invariant violations;
- last error.

No remote analytics.

---

# 46. BRANDING / ATTRIBUTION

Working product name:

# **Supply Chain Autonomous Control Tower**

Possible subtitle:

> **Detect. Challenge. Decide. Simulate.**

Footer:

> Concept and product direction: Rubens Santos  
> Synthetic demonstration environment.

Do not imply endorsement by Anthropic, OpenAI, Claude, ChatGPT, or any employer.

Claude Code may be credited in project documentation as a development tool if desired, but the product must not imply official partnership.

---

# 47. README REQUIREMENTS

README should explain:

- what the project demonstrates;
- why it exists;
- architecture;
- synthetic data;
- zero-cost runtime;
- how to run;
- how to test;
- how the simulation works;
- what “agents” mean in MVP;
- limitations;
- future AI adapter.

Important transparency statement:

> The MVP agents are deterministic analytical modules operating over a simulation engine. They are deliberately not dependent on paid LLM APIs. Numerical recommendations are computed by code and remain auditable. The architecture is designed so LLM-backed reasoning can be added later without replacing the numerical source of truth.

---

# 48. DEVELOPMENT PRIORITY ORDER

When forced to choose, prioritize in this exact order:

1. numerical correctness;
2. causal integrity;
3. domain credibility;
4. explainability;
5. decision quality;
6. user experience;
7. visual polish;
8. animation;
9. breadth of features.

A beautiful incorrect Control Tower is a failed project.

---

# 49. ANTI-SCOPE-CREEP RULES

Before adding any new feature, ask internally:

1. Does it strengthen the event → decision → consequence story?
2. Does it improve credibility?
3. Does it make the demonstration easier to understand?
4. Can it run for zero additional monetary cost?
5. Is it more important than finishing the current milestone?

If not, put it in backlog.

Do not expand into:

- HR;
- CRM;
- procurement approval workflows;
- generic ERP;
- real email;
- login;
- social features;
- chat;
- user roles;
- notifications;
- mobile app.

This is a **Supply Chain decision system**, not an enterprise suite.

---

# 50. FIRST EXECUTION TASK FOR CLAUDE CODE

Start with **M0 only**.

Do not attempt to build the whole project in one pass.

Execute:

1. inspect the current directory;
2. initialize the project if needed;
3. create the React + TypeScript + Vite foundation;
4. enable strict TypeScript;
5. establish folders;
6. create design tokens/base styles;
7. configure lint/test/build;
8. create `CLAUDE.md`;
9. create all required docs files;
10. populate `docs/COST_REGISTER.md` with the initial register;
11. create a minimal landing screen with:
    - “Uma empresa está operando.”
    - “Algo acabou de dar errado.”
    - “ENTRAR NA CONTROL TOWER”
12. add no business simulation yet;
13. run lint;
14. run tests;
15. run build;
16. update `docs/STATUS.md`.

When M0 is stable, proceed to M1.

---

# 51. CLAUDE CODE COMPLETION REPORT FORMAT

At the end of every milestone, report:

```text
MILESTONE:
STATUS: COMPLETE | PARTIAL | BLOCKED

DELIVERED:
- ...

TESTS:
- lint:
- unit:
- e2e:
- build:

COST CHECK:
- new paid dependencies: NONE / list
- new external services: NONE / list

KNOWN ISSUES:
- ...

NEXT:
- ...
```

If something is not complete, do not label it complete.

---

# 52. FINAL PRINCIPLE

The project is successful only when the viewer understands this:

> The Control Tower did not merely display a problem.
>
> It detected the operational consequence, examined competing responses, rejected weak actions, selected a feasible plan, simulated the future, and showed the measurable difference between acting and doing nothing.

Everything else is secondary.
