# Architecture Decision Records

Each ADR records one load-bearing choice: the forces, the decision, and what it costs. They are
written after the fact — every decision here was forced by something that actually happened or by
a constraint the deployment could not ignore. Same house rule as
[`../lessons-learned.md`](../lessons-learned.md): a rule that cites no failure or force is opinion.

ADRs are numbered sequentially and never renumbered. Superseded decisions get a new ADR that names
the one it replaces.

| ADR | Decision | Status |
|---|---|---|
| [0001](0001-one-codebase-config-driven.md) | One codebase, config-driven — not two forks | Accepted |
| [0002](0002-model-fallback-turn-local.md) | Model fallback is turn-local; do not add a fallback agent | Accepted |
| [0003](0003-gpu-lock-at-inference-boundary.md) | Lock the GPU at the inference boundary, not in a prompt hook | Accepted |
| [0004](0004-safety-gates-deterministic.md) | Safety gates must be deterministic, outside the model | Accepted |
| [0005](0005-phase-gates-manual.md) | Phase gates between research and commercialization are manual | Accepted |
| [0006](0006-docs-live-with-code.md) | Docs and reasoning live with the code; every rule cites the failure that produced it | Accepted |
