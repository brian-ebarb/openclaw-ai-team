# ADR-0002: Model fallback is turn-local; do not add a fallback agent

Status: Accepted (2026-12-28)

## Context

The cloud providers hit two walls: a short one (session limit, HTTP `429`) and a long one (weekly
usage limit, HTTP `402`). When either fires mid-turn, the turn has to land somewhere or the run
dies. The documented analysis is in [`../local-failover.md`](../local-failover.md).

One shape of fix suggests itself: dedicate a **fallback agent** — a standby agent whose job is to
pick up when the primary is limited. That adds a second agent to coordinate, a second workspace, a
second set of instructions to keep in sync, and a second thing that can itself fail. It also fights
the routing rules: the orchestrator routes by output type, and "the primary is rate-limited" is not
an output type.

OpenClaw's `agents.defaults.model.fallbacks` already does what is needed: when the primary fails
with a failover-worthy error, the **same agent turn** retries on the next model in the chain. The
fallback is a model, not an agent. Cooldowns, recovery, and re-probing of the primary are internal
and per-agent — no coordination layer required.

## Decision

Every agent's model config uses the object form `{ primary, fallbacks }`, with all fallbacks
pointing at the same local model tag the local worker uses. Fallback happens **inside the running
turn** on the same agent. No fallback agent is added, and none should be: a rate-limited provider
is a property of the turn, not a role in the org chart.

## Consequences

- Failover requires zero orchestration changes. The session's selected model never changes; when
  the cooldown expires or the weekly window resets, the primary resumes with no intervention.
- A turn that falls back runs with the local model's context window and output budget, not the
  cloud model's. Long transcripts are compacted, not sent whole. That is stated plainly in
  `../local-failover.md` as behaviour of the fallback, not a failure of it.
- The fallback request lands on the local GPU with **no board read** — it is not a spawn. That gap
  is what ADR-0003 addresses, at the boundary rather than in an agent.
- Trade-off: two cloud agents falling back at the same moment is not coordinated. The documented
  position is to accept the slowness until contention actually shows up, then harden — not to
  harden before.
