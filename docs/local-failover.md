# Local Failover

## The problem

The cloud providers (Ollama Cloud and friends) hit two kinds of wall: a short one — a **session
limit**, usually a `429` — and a long one — a **weekly usage limit**, usually a `402`. When either
fires mid-turn, the orchestrator's turn has to land somewhere else, or the whole run dies.

The obvious place to put that fallback is `agents.defaults.model.fallbacks`: OpenClaw will try the
next model in the chain **inside the same agent turn** when the primary fails with a
failover-worthy error. What it does *not* do is call another agent — so the fallback has to be a
**model** the local machine can serve.

That model is the same one the local subagents already use, on the same GPU. The local side
already has a discipline for "one thing on the GPU at a time" (see [`concurrency.md`](concurrency.md)),
enforced by agents **reading a board file before they spawn**. A fallback is not a spawn: it lands
on the local endpoint from inside a running turn, with no board read.

## Start without a proxy

In practice this works, and it is the recommended first step:

- Every agent's `fallbacks` points at the **same local model tag** the spawn pattern uses, so the
  weights load once and stay in VRAM. Nothing new to configure on the local server.
- Subagent runs are already serialized by the board, so the ordinary traffic is one request at a
  time.
- The local server queues a second concurrent request internally, and the model is small enough
  for the card. A single in-turn fallback alongside a running subagent is slow, not fatal.

The residual exposure is honest and narrow: **two cloud agents falling back at the same moment**,
or one falling back while a subagent is mid-run, is not coordinated by anything. If that shows up
as slow responses, evictions, or out-of-memory errors, that is the signal to add the boundary
below — not before.

## Optional hardening: lock at the inference boundary

When contention actually appears, put the lock where the request is made: a small
OpenAI-compatible reverse proxy in front of the local endpoint, and point the fallback provider's
`baseUrl` at the proxy. The proxy serializes; agents keep their board protocol untouched.

A plugin hook is not a substitute here. The available model hooks are
`before_model_resolve` (may only return `providerOverride` / `modelOverride`),
`agent_turn_prepare`, `before_prompt_build`, `before_agent_run`, `before_agent_reply`, and the
observation-only `llm_input` / `llm_output` / `model_call_started` / `model_call_ended`. None of
them wraps the outbound HTTP call, and none can hold a lock for the duration of a streaming
response. The proxy can, and in one process — no daemon, no shared memory, no IPC.

## What the proxy does

1. **Accepts** `POST /v1/chat/completions` (streaming SSE and non-streaming) and `GET /v1/models`.
2. **Queues** the request FIFO. It is one process, so the queue is an in-memory array plus a
   "serving now" slot.
3. **Acquires the board lock** when it reaches the head: writes
   `REQUEST_LOCK: <id> @ <ISO>` and `MODEL_STATE: busy` into `ops/GPU_BOARD.md`, then forwards.
4. **Holds the lock until the response ends** — upstream `end`, `close`, `aborted`, or `error`.
   A client that disconnects mid-stream aborts the upstream request and still releases.
5. **Releases in a `finally` path**: `REQUEST_LOCK: none`, `LAST_SUBAGENT_COMPLETED: <ts>`,
   `MODEL_STATE: warm`, then starts the next queued request.
6. **Guards against stale locks** that predate the process: a heartbeat refreshes `LOCKED_AT`
   every 15 s while serving, and any `REQUEST_LOCK` older than 10 minutes with no live connection
   is cleared on startup and on the next acquire. `SIGTERM` / `SIGINT` clear the lock.

## Two locks, two jobs

The existing `STATUS / LOCKED_BY` fields stay exactly as they are. They coordinate **spawns** —
one subagent system-wide — and are written by agents that follow the protocol in
[`concurrency.md`](concurrency.md). The proxy uses its **own field**, `REQUEST_LOCK`, and ignores
`STATUS` entirely.

That split is the deadlock guard. An agent that legitimately claimed `STATUS=IN_USE` for a
subagent, and then falls back to the local model, will have its request served normally: the proxy
is the only authority for inference serialization, and it does not read the agent-written status.
Equally, an agent must not treat `REQUEST_LOCK` as "spawn blocked".

So the board gains three lines, and keeps the rest:

```
STATUS: AVAILABLE | IN_USE        # spawn coordination, agent-written
LOCKED_BY: <agent-id>
LOCKED_AT: <timestamp>
REQUEST_LOCK: none | <reqId> @ <ISO>   # inference coordination, proxy-written
LAST_SUBAGENT_COMPLETED: <timestamp>
MODEL_STATE: warm | cold | busy
NOTE: <free text>
```

## All-agent fallback configuration

Every agent must use the object form. A per-agent **string** override (`"model": "provider/model"`)
sets only the primary and silently bypasses the fallback chain, so every entry becomes
`{ primary, fallbacks }`, and `agents.defaults.model` carries the same chain as a safety net.

All fallbacks point at the **same** local model tag — the one the spawn pattern already uses — so
the weights load once into VRAM and stay there. The fallback's provider is the provider that
carries that local worker; its `baseUrl` is the inference server directly in the no-proxy setup,
or the proxy once the hardening step is taken:

```jsonc
// agents.defaults
"model": {
  "primary": "ollama/gemma-example:12b",
  "fallbacks": ["ollama/your-local-worker-model"]
},

// agents.entries.<agent>  — object form, not a string
"model": {
  "primary": "ollama-remote/your-cloud-model",
  "fallbacks": ["ollama/your-local-worker-model"]
}
```

`config/openclaw.example.json` shows the object form on every agent entry.

### Cooldowns and recovery

There is no configurable cooldown block. Cooldowns are internal and per-agent (state in the
per-agent SQLite `usageStats`): 30 s, then 1 min, then a 5 min cap, and they can be scoped to one
model so a sibling model on the same provider can still serve.

What matters is classification: OpenClaw already treats `429`, "Too many concurrent requests",
"ThrottlingException", and `402` weekly-window messages such as "weekly usage limit exhausted" as
`rate_limit` — a failover-worthy error. So both walls fail over without configuration.

Recovery is automatic. The session's **selected** model never changes; the fallback is
turn-local. When the cooldown expires the primary is probed again near expiry, and once the weekly
window resets the cloud model answers again with no intervention. Expect a short bounded
same-model retry before the chain advances, which is intended.

One consequence to state plainly: a turn that falls back to the local model runs with the local
model's context window and output budget, not the cloud model's. A long cloud transcript is
compacted, not sent whole. That is a behaviour of the fallback, not a failure of it.

## Verification checklist

1. **Normal local worker run** — a small local subagent leaves `REQUEST_LOCK` set while it runs
   and cleared afterwards; `MODEL_STATE` returns to `warm`.
2. **Simulated `429`** — a primary that returns `429` completes on the fallback, and the session's
   selected model still reports the cloud one.
3. **Two simultaneous requests** — the second queues; only one upstream connection is open at a
   time; `REQUEST_LOCK` shows the holder swapping.
4. **Dropped request** — aborting mid-stream clears `REQUEST_LOCK` and the next request is served
   immediately; killing the proxy mid-request leaves a lock the stale guard clears on restart.

## What this is not

It is not a general model router, and it does not decide which model a turn should use. It is one
lock, in one place, around the one resource that cannot be shared — and it is the escalation step,
not the default setup.
