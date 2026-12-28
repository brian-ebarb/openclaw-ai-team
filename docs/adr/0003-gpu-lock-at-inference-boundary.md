# ADR-0003: Lock the GPU at the inference boundary, not in a prompt hook

Status: Accepted (2026-12-28)

## Context

One GPU serves all local inference, so the system enforces one subagent at a time — agents read
the board file (`ops/GPU_BOARD.md`) before spawning (`../concurrency.md`). A model fallback is
not a spawn: it lands on the local endpoint from inside a running turn, with no board read at all
(`../local-failover.md`).

Two places could close that gap:

1. **A prompt hook.** The available model hooks (`before_model_resolve`, `agent_turn_prepare`,
   `before_prompt_build`, `before_agent_run`, `llm_input`, `llm_output`, `model_call_started`,
   `model_call_ended`) were examined. None wraps the outbound HTTP call; none can hold a lock for
   the duration of a streaming response; `before_model_resolve` may only return provider/model
   overrides. A hook is also just instructions that fire at the right moment — the same class of
   mechanism that failed in `../lessons-learned.md` §11: a convention in a surface the runtime
   does not actually use is not a control.
2. **The inference boundary.** A small OpenAI-compatible reverse proxy in front of the local
   endpoint. It is one process, so the queue is an in-memory array: it serializes the request,
   holds the lock until the response ends (including client disconnects and upstream errors), and
   releases in a `finally` path with a stale-lock guard.

## Decision

If and when contention appears, lock at the **inference boundary**: a reverse proxy that acquires
a dedicated `REQUEST_LOCK` field on the board and serializes `/v1/chat/completions`. No agent
protocol changes. The proxy ignores the agent-written `STATUS` field entirely; agents keep reading
`STATUS` for spawns only. This is the escalation step, not the default setup — start without a
proxy.

## Consequences

- Two locks, two jobs, no deadlock: an agent that legitimately holds `STATUS=IN_USE` for a spawn
  and then falls back to the local model gets served, because the proxy never reads `STATUS` and
  agents never treat `REQUEST_LOCK` as "spawn blocked".
- The lock survives the client: a mid-stream abort clears the lock, and a killed proxy leaves a
  lock the stale guard clears on restart. A prompt hook cannot express any of that.
- Cost: one more process to run, and the board gains three lines. Accepted deliberately, because
  the failure it prevents (silent VRAM contention between a fallback and a spawn) is invisible
  otherwise.
- Trade-off: it only helps local requests routed through the proxy. Anything that talks to the
  worker directly bypasses it — same accepted limit as the proxy being one process.
