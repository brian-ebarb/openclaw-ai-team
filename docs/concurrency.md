# Concurrency and the GPU Board

## The constraint

All local inference shares **one GPU**. Running two local subagents simultaneously does not
produce parallelism; it produces two slow subagents competing for the same VRAM, and often one
that fails outright.

So the system enforces a hard rule: **exactly one subagent runs system-wide at any moment.**

This is not a limitation of the design; it is a property of the hardware that the design
acknowledges instead of ignoring.

## The board

Concurrency is coordinated through a plain-text board file (`ops/GPU_BOARD.md`) plus a lock file.
It is deliberately dumb: a human-readable file that any agent can read, with no daemon and no
shared memory.

```
STATUS: AVAILABLE | IN_USE
LOCKED_BY: <agent-id>
LOCKED_AT: <timestamp>
REQUEST_LOCK: none | <reqId> @ <ISO>   # written by the inference proxy, not by agents
LAST_SUBAGENT_COMPLETED: <timestamp>
MODEL_STATE: warm | cold | busy
NOTE: <free text>
```

## Protocol

1. **Read before spawning.** Never assume the GPU is free.
2. **Acquire the lock** and write `IN_USE` with your agent id and timestamp.
3. **Spawn exactly one** worker.
4. **Wait for completion**, bounded by the configured run timeout.
5. **Release** — set `AVAILABLE`, record the completion timestamp and whether the model is warm.

`MODEL_STATE` matters operationally: a cold model adds a significant load time to the first task,
so a warm model is worth preserving between closely spaced runs.

## Stale locks

Locks outlive their owners. A crashed agent, a killed container, or an abandoned run leaves a lock
that will block every other agent indefinitely.

The board therefore records a note on release, and stale locks are identified by age rather than
assumed valid. The recorded practice is to annotate the release with who broke the lock and why,
rather than silently clearing it — so that the failure is visible later.

## Zombie protocol

A spawn that produces no output is not necessarily a failed spawn. The failure modes are distinct
and need different responses:

| Symptom | Likely cause | Response |
|---|---|---|
| Process alive, no tokens for minutes | Working through tool calls | Wait, bounded by timeout |
| Timeout reached, partial output | Task too large | Decompose smaller and retry |
| Immediate exit, no output | Bad model name or config | Fix config, do not retry blindly |
| Repeated empty responses | Context exhausted | Reduce task size |

**Never silently fall back to doing the work yourself.** A fallback that hides a broken chain
removes the signal that the chain is broken. If the local worker fails, that is recorded.

## Why the local worker is used at all

Cost and locality. A bounded micro-task — classify these items, draft this caption, produce this
pseudocode — does not justify a cloud round trip. The local worker handles those, and cloud models
handle open-ended reasoning where a large context window is the actual requirement.

The lane split is documented in `skills/subagent-spawn-pattern/SKILL.md`.

## When a cloud model fails over to the local one

The single-GPU rule above is enforced by agents reading the board before they spawn. A model
fallback is not a spawn: the request lands on the local endpoint from inside a running turn,
with no board read at all. Locking inference **at the endpoint** — a small proxy that acquires
`REQUEST_LOCK` and serializes requests — is documented in
[`local-failover.md`](local-failover.md). `STATUS` keeps its job (spawn coordination); the proxy
uses its own field, so the two never deadlock.
