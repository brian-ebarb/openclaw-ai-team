# ADR-0005: Phase gates between research and commercialization are manual

Status: Accepted (2026-12-28)

## Context

Some pipelines are two-phase: research first, then commercialization, where phase two consumes
phase one's output. The first version let phase two start when phase one "handed off"
(`../delegation-model.md`, `../architecture.md`).

That failed in a specific, costly way (`../lessons-learned.md` §6): the downstream agent observed
the handoff, treated it as permission, and began work against research that had not been delivered
yet. Output was produced against nothing and had to be discarded mid-run.

Automating the gate suggests itself — fire phase two on phase one's completion event. But that is
exactly the mechanism that already failed: a completion event carries "phase one ended," not
"phase one's findings are here and they are good." The orchestrator's review of the research
output is a judgment step, and the review is manual by design (a completion message is a claim,
not a result).

## Decision

Two-phase pipelines are gated on an **explicit message from the orchestrator** that carries the
upstream findings. A "completed" event is not a "go" event. The orchestrator reviews the research
first, then sends the go.

Related state distinction, kept deliberately separate: **STANDBY** means "do not begin phase two
until you receive a go"; **HALTED** means "do no work at all, including phase one." Conflating the
two lets the upstream phase keep running after a stop order, which defeats the stop.

## Consequences

- Phase-two work always builds on delivered, reviewed findings. No more mid-run discards.
- The cost is latency: a human-or-orchestrator step sits between phases. Accepted — the alternative
  was spending a full run producing unusable output.
- The gate is one more thing the orchestrator must not skip, and it is checked in review like every
  other rule. The rules that keep recurring are the ones that only hold while someone reads them at
  dispatch time (`../lessons-learned.md` §9).
- Trade-off: the orchestrator is a throughput bottleneck at every phase boundary. That is the
  structural reviewer working as intended (`../architecture.md`) — the same asymmetry that makes
  the whole org chart worth having.
