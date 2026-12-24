---
name: heartbeat-format
description: Canonical control-state format for all agents, stored in the system-owned monitor scratch (HEARTBEAT.md is retired in OpenClaw 2026.10.2). Defines STATUS/LAST_BRAIN_ACTIVITY/WAITING_FOR fields, per-agent job ids, and the openclaw automations scratch commands. Use when reading or writing an agent control state or checking teammates status.
---

# Heartbeat / Control-State Format (Shared Spec)

**Status:** CANONICAL — single source of truth for all agents
**Owner:** Bob Sello, COO (this skill is shared)
**Updated:** 2026-10-13 — migrated from workspace `HEARTBEAT.md` to system-owned **monitor scratch** (OpenClaw 2026.10.2)

## ⚠️ The workspace `HEARTBEAT.md` file is RETIRED

As of OpenClaw **2026.10.2** the runtime **no longer creates or reads** a workspace `HEARTBEAT.md`.
**Do NOT create or write one** — it would be ignored dead weight. Control state now lives in the
**system-owned monitor scratch** attached to each agent's Heartbeat automation job.

Read/write it with:

```bash
openclaw automations scratch <jobId>              # read current block
openclaw automations scratch <jobId> --set "…"    # replace the block
openclaw automations scratch <jobId> --file notes.md   # set from a file
openclaw automations scratch <jobId> --unset       # clear
```

`openclaw cron scratch <jobId>` is the same command (alias).

### Finding your job id

```bash
openclaw automations list --all | grep "Heartbeat (<your-agent-id>)"
```

Current ids (2026-10-13):

| Agent | Heartbeat job id |
|---|---|
| Bob | `<BOB_JOB_ID>` |
| Paul | `<PAUL_JOB_ID>` |
| Rita | `<RITA_JOB_ID>` |
| Michael | `<MICHAEL_JOB_ID>` |

## Purpose

Each agent's control state — what it is doing right now and what it is waiting on — lives in that
agent's monitor scratch, in this exact structured format. No notes, no summaries, no completion
logs. Task history goes in `memory/YYYY-MM-DD.md`.

## Required Fields (in this order)

```
STATUS: [IDLE | WORKING | WAITING | WAITING_FOR_SUBAGENT | HALTED]
LAST_BRAIN_ACTIVITY: [unix timestamp]
BRAIN_LEASE_SECONDS: [900 for Bob, 1800 for everyone else]
WAITING_FOR: [none | description of what you're waiting for]
DELEGATED_AT: [unix timestamp or none]
HEARTBEAT_CHECKS: [number]
```

## Optional Fields (agent-specific)

| Field | Used by | Purpose |
|---|---|---|
| `INPUT_AWAITING` | Bob | `true | false` — whether Bob has inbound from the owner or another agent |
| `CURRENT_PROJECT` | Paul, Michael | Project name or `none` |

## Per-Agent BRAIN_LEASE_SECONDS

- **Bob:** 900 (15 min) — Bob's heartbeat is the most active
- **Paul, Rita, Michael:** 1800 (30 min) — they work in longer arcs

## Per-Agent STATUS Values

The four base values (`IDLE`, `WORKING`, `WAITING`, `HALTED`) are common to all. One extension:

- **WAITING_FOR_SUBAGENT** (Paul, Rita, Michael) — equivalent to Bob's `WAITING`, used when waiting specifically for a subagent to return

## Examples

### Bob (COO)
```
STATUS: IDLE
LAST_BRAIN_ACTIVITY: 1784316000
BRAIN_LEASE_SECONDS: 900
WAITING_FOR: none
DELEGATED_AT: none
HEARTBEAT_CHECKS: 0
INPUT_AWAITING: false
```

### Paul (CTO)
```
STATUS: IDLE
LAST_BRAIN_ACTIVITY: 1784297694
BRAIN_LEASE_SECONDS: 1800
WAITING_FOR: none
CURRENT_PROJECT: none
```

### Rita (CDO)
```
STATUS: IDLE
LAST_BRAIN_ACTIVITY: 1784297694
BRAIN_LEASE_SECONDS: 1800
WAITING_FOR: none
```

### Michael (CMO)
```
STATUS: IDLE
LAST_BRAIN_ACTIVITY: 1784297694
BRAIN_LEASE_SECONDS: 1800
WAITING_FOR: none
CURRENT_PROJECT: none
```

## Special: HALTED

`STATUS: HALTED` means: do not perform any work. The owner or Bob has paused this agent. A halted agent should:
- Not respond to inbound messages except with a single NO_REPLY
- Not update LAST_BRAIN_ACTIVITY
- Not start any new work
- Wait for explicit un-halt from Bob

## Reading another agent's state

To check a teammate's control state, read *their* monitor scratch (not a file):

```bash
openclaw automations scratch <their-job-id>
```

## Anti-Patterns

- ❌ Creating or writing a workspace `HEARTBEAT.md` (retired — ignored by the runtime)
- ❌ Embedding notes, summaries, or completion logs in the scratch block
- ❌ Adding fields not in this spec
- ❌ Reordering fields
- ❌ Using BRAIN_LEASE_SECONDS > 1800 (delays stall detection)
- ❌ Forgetting to update LAST_BRAIN_ACTIVITY on every significant action
