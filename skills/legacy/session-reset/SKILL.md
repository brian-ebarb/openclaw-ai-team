---
name: session-reset
description: Reset a bloated agent session by sending /compact or /new to clear context bloat. Use when a department head (Paul, Rita, Michael) shows IDLE but is unresponsive to messages, appears stuck, has not completed a delegated task despite reporting complete, or shows HEARTBEAT_CHECKS of 4 or more with no progress. Also use preventatively if a session has been running a long complex task. Triggers on: "session is stuck", "agent is unresponsive", "context bloat", "reset session", "compact the session".
---

# Session Reset Skill

When a department head's session becomes bloated (context window filled, stuck, unresponsive), reset it using `/compact`.

## Trigger Conditions

- Agent shows IDLE in HEARTBEAT but is unresponsive to messages
- HEARTBEAT_CHECKS >= 4 with no task completion
- Agent reports task complete but nothing appears in deliverables (relay, files, etc.)
- Session has been running a long complex task
- Any "timeout" or "context bloat" symptoms

## Reset Procedure

### Step 1: Send /compact

```json
{
  "sessionKey": "agent:{name}:main",
  "message": "/compact"
}
```

Use `sessions_send` with the agent's session key.

### Step 2: Send Wake Message

After compact, send a follow-up to restore context:

```
sessions_send sessionKey="agent:{name}:main" message="[Bob Sello, COO] - Session compacted. Stand by for tasks."
```

### Step 3: Verify

Check agent's HEARTBEAT.md and verify STATUS is IDLE. Then proceed with the task or nudge.

## Session Keys

- Paul (CTO): `agent:paul:main`
- Rita (CDO): `agent:rita:main`
- Michael (CMO): `agent:michael:main`

## Example

Michael is IDLE but shows HEARTBEAT_CHECKS=7 with no output:

```
sessions_send sessionKey="agent:michael:main" message="/compact"
# wait
sessions_send sessionKey="agent:michael:main" message="[Bob Sello, COO] - Session compacted. Stand by for tasks."
```

## Notes

- `/compact` trims context but preserves essential state
- `/new` starts fresh but loses all context — use only as last resort
- Always follow /compact with a wake message so the agent knows to continue
- After reset, re-delegate the task if needed
