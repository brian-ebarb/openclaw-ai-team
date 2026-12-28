# Changelog

All notable changes to this repository are documented here.

## v0.1.0 — 2026-12-28

First public release. This is the sanitized operating documentation plus the small set of scripts
that make its safety rules real. Nothing here is a runnable product; the artifact is the structure
and the reasoning behind it.

### Highlights

- **Multi-agent operating model.** Four agents — an orchestrator (COO) and three department heads
  (CTO, CDO, CMO) — with role boundaries enforced by an output-type routing test, explicit
  delegation briefs, and manual phase gates between research and commercialization. See
  [`docs/delegation-model.md`](docs/delegation-model.md) and
  [`docs/architecture.md`](docs/architecture.md).
- **Docs set with provenance.** Every operational rule cites the failure that produced it
  ([`docs/lessons-learned.md`](docs/lessons-learned.md)), including the local failover design for
  cloud rate limits ([`docs/local-failover.md`](docs/local-failover.md)) and the architecture
  decision records in [`docs/adr/`](docs/adr/).
- **Concurrency on one GPU.** Exactly one subagent system-wide, coordinated through a plain-text
  board file (`ops/GPU_BOARD.md`) with stale-lock and zombie-process rules
  ([`docs/concurrency.md`](docs/concurrency.md)).
- **Control-state format.** Agent status survives in system-owned monitor scratch after the
  workspace heartbeat file was retired by the platform
  ([`docs/control-state.md`](docs/control-state.md)).
- **Decision model + hardened gate.** A cheap non-autoregressive decision scorer
  (`scripts/decision-decide.mjs`) wrapped by a deterministic safety gate
  (`scripts/decision-gate.mjs`) — mandatory failures block before the model is called, and a
  failed decision request is never an approval. Now covered by tests
  (`tests/decision-gate.test.mjs`) and a no-model demo
  (`examples/decision-gate-demo.mjs`).
- **Config sanitizer.** `scripts/sanitize-config.mjs` strips credentials from a live config and
  refuses to emit any value it still considers a live credential; `config/openclaw.example.json`
  is its sanitized output.
- **Skills.** Cross-agent protocols in `skills/shared/`, superseded skills kept in
  `skills/legacy/` with history, and per-agent skills under `agents/*/skills/`.
- **CI.** Node test suite plus a Markdown link checker run on every push and pull request.

### Known limitations

- This repo is **not a framework or a runnable product** — it is the operating documentation and
  the few scripts that enforce its rules. Running the stack requires OpenClaw, a model provider,
  and your own configuration.
- **Model names and endpoints are placeholders** (`your-orchestrator-model`,
  `your-local-worker-model`, and friends). Model landscapes move faster than repositories; any
  capable model can fill any role.
