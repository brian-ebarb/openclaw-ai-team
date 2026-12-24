# Control State

## The problem this solves

An agent needs a place to record **what it is doing right now** and **what it is waiting on**, so
that it — and its orchestrator — can resume after a restart instead of guessing.

The original implementation used a workspace file, `HEARTBEAT.md`, written by the agent and read
by the runtime. That model was **retired in OpenClaw 2026.10.2**: the runtime no longer creates or
reads a workspace heartbeat file.

Creating one now would be inert. It would look like control state and be ignored.

## The current model

Control state lives in **system-owned monitor scratch**, attached to each agent's Heartbeat
automation job.

```bash
openclaw automations scratch <jobId>                    # read
openclaw automations scratch <jobId> --set "…"          # replace
openclaw automations scratch <jobId> --file notes.md    # set from file
openclaw automations scratch <jobId> --unset            # clear
```

`openclaw cron scratch <jobId>` is the same command under the older name.

Find your job id with:

```bash
openclaw automations list --all | grep "Heartbeat (<agent-id>)"
```

## Format

The stored block keeps the same structured fields that the old file used:

```
STATUS: [IDLE | WORKING | WAITING | WAITING_FOR_SUBAGENT | HALTED]
LAST_BRAIN_ACTIVITY: <unix timestamp>
BRAIN_LEASE_SECONDS: <900 for orchestrator, 1800 for departments>
WAITING_FOR: <none | description>
DELEGATED_AT: <unix timestamp or none>
HEARTBEAT_CHECKS: <number>
```

Optional, per agent: `INPUT_AWAITING` (orchestrator), `CURRENT_PROJECT` (department heads).

Rules that matter:

- **No history in the control block.** Task narrative belongs in `memory/YYYY-MM-DD.md`.
- **Update `LAST_BRAIN_ACTIVITY` on every significant action.** A stale lease is how a stalled
  agent gets detected.
- **Read a teammate's state from their scratch**, not from a file you expect to exist.

## Lease semantics

`BRAIN_LEASE_SECONDS` is the window after which an agent that has not updated its activity stamp
is considered stalled. The orchestrator uses a shorter lease because it acts more often; the
department heads use a longer one because they work in longer arcs.

The lease is a liveness signal, not a permission. A live-but-silent agent is still a problem —
which is why activity stamps are updated on action, not on heartbeat.

## Migration note

Migrating from the old model is a documentation change, not a data migration for a new install.
Existing workspaces can run `openclaw doctor --fix`, which imports legacy heartbeat instructions
into monitor scratch, converts valid legacy `tasks:` entries into cron jobs, and archives the
original file.

The operational lesson is broader than the feature: **a convention that lives in a file the
runtime does not read is not a control.** Verify that the mechanism you are relying on is the one
the platform actually consumes.
