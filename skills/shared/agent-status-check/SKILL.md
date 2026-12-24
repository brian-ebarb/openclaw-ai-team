---
name: agent-status-check
description: Check the status of delegated department-head agents (Paul, Rita, Michael) without sessions_send timeouts. Use after delegating, when waiting on completion, when sessions_send times out, or during heartbeat WAITING cycles to verify progress via session liveness, control state (monitor scratch), completion markers, and deliverable APIs.
---

# Agent Status Check Skill

## Purpose
Check the status of department head agents (Paul, Rita, Michael) without causing timeouts or blocking their work. Use file-based status checks and API deliverable polling instead of sessions_send polling.

## When to Use
- After delegating a task to Paul, Rita, or Michael
- When waiting for completion and need to verify progress
- When sessions_send returns timeout but agent may still be working
- During heartbeat cycles while STATUS = WAITING

## Critical Rule
**Do NOT poll sessions_send repeatedly.** This causes timeouts when agents are mid-task. Use file and API checks instead.

---

## Status Check Sequence

### Step 1 — Check Session Liveness (sessions_list)
**Before anything else**, verify the agent's session is actually alive:

```bash
sessions_list limit=5 messageLimit=2
```

Look at the agent's session entry:
- `updatedAt` — Unix timestamp in milliseconds. If it's recent (within last few minutes), the session is alive and actively polling.
- `abortedLastRun: true` — the previous run was killed/interrupted. May need manual recovery.
- `model` — confirms which model the session is using.

**Example:** Paul's session showing `updatedAt: 1773967507586` (milliseconds) — that's a recent timestamp indicating he's alive and working, even if his control state is stale.

A sessions_send timeout while `updatedAt` is recent **does not mean the agent is broken** — it means the agent is mid-task and didn't poll incoming messages. Do NOT treat this as a failure condition.

### Step 2 — Read Their Control State (monitor scratch)
There is no `HEARTBEAT.md` file anymore (retired in OpenClaw 2026.10.2). Read the agent's
system-owned monitor scratch:

```bash
openclaw automations scratch <PAUL_JOB_ID>   # Paul
openclaw automations scratch <RITA_JOB_ID>   # Rita
openclaw automations scratch <MICHAEL_JOB_ID>   # Michael
```

(Job ids can be re-confirmed with `openclaw automations list --all | grep Heartbeat`. See `heartbeat-format` for the current table.)

**Key fields:**
- `STATUS: WORKING` → Actively processing
- `STATUS: WAITING_FOR_SUBAGENT` → Spawned coder, running
- `STATUS: IDLE` → May be complete (check for DONE.md or deliverables)
- `LAST_BRAIN_ACTIVITY` → Unix timestamp; if >1 hour old and IDLE, may be stalled

### Step 3 — Check for Completion Markers
```bash
# Paul's projects
ls -la ~/.openclaw/workspace-paul/projects/*/DONE.md 2>/dev/null

# Rita's research output
ls -la ~/.openclaw/workspace-rita/research/*.json 2>/dev/null | tail -5

# Michael's content output
ls -la ~/.openclaw/workspace-michael/output/*.json 2>/dev/null | tail -5
```

**If DONE.md exists or output files present:** Agent likely finished. Process results.

### Step 3 — Read Their Recent Memory
```bash
# Today's memory log
tail -100 ~/.openclaw/workspace-paul/memory/$(date +%Y-%m-%d).md
tail -100 ~/.openclaw/workspace-rita/memory/$(date +%Y-%m-%d).md
tail -100 ~/.openclaw/workspace-michael/memory/$(date +%Y-%m-%d).md
```

**Look for:**
- "COMPLETE" markers
- API POST confirmations
- Deliverable summaries
- File paths to outputs

### Step 4 — Poll Their Deliverable API (If Applicable)
```bash
# Rita's findings feed
curl -s http://host.docker.internal:3001/api/findings?limit=10

# Michael's content feed
curl -s http://host.docker.internal:3001/api/content-feed?limit=20

# Check if new items appeared since delegation
```

**If items present with recent timestamps:** Agent completed and posted.

### Step 5 — Only Then Consider sessions_send
Use sessions_send ONLY if:
- HEARTBEAT shows IDLE for >1 hour
- No DONE.md, no output files, no API deliverables
- Memory shows no completion entry

**Nudge format:**
```
sessions_send sessionKey="agent:paul:main" message="[Bob Sello, COO] - Status check: are you done with [task]? If complete, send summary. If blocked, tell me what you need."
```

---

## Timeout Pattern Recognition

**sessions_send timeout does NOT mean agent is broken.** It often means:
- Agent is mid-task (e.g., scraping images, running subagent)
- Agent's session is busy and not polling messages
- Agent will complete and write files without needing to reply

**Correct response to timeout:**
1. Do NOT retry sessions_send
2. Check their monitor scratch (likely still WORKING)
3. Wait for file/API deliverables to appear
4. Set your STATUS = WAITING with note "Agent actively working"

---

## File Paths Reference

| Agent | Control state (monitor scratch) | Memory | Output |
|-------|-----------|--------|--------|
| Paul | `openclaw automations scratch <PAUL_JOB_ID>` | `~/.openclaw/workspace-paul/memory/YYYY-MM-DD.md` | `~/.openclaw/workspace-paul/projects/*/DONE.md` |
| Rita | `openclaw automations scratch <RITA_JOB_ID>` | `~/.openclaw/workspace-rita/memory/YYYY-MM-DD.md` | `~/.openclaw/workspace-rita/research/*.json` |
| Michael | `openclaw automations scratch <MICHAEL_JOB_ID>` | `~/.openclaw/workspace-michael/memory/YYYY-MM-DD.md` | `~/.openclaw/workspace-michael/output/*.json` |

---

## Integration with AGENTS.md

This skill complements the Waiting & Completion Detection section in AGENTS.md. Use this sequence every heartbeat while STATUS = WAITING:

1. Increment HEARTBEAT_CHECKS
2. Run Steps 1-4 above (file checks, not message polls)
3. If complete markers found → process results, clear WAITING
4. If still working → no action, wait next heartbeat
5. If HEARTBEAT_CHECKS >= 4 and IDLE → send nudge (Step 5)

---

## Example Workflow

**You delegated to Michael at 06:00.**

**06:15 Heartbeat:**
- Check Michael's control state → STATUS: WORKING
- Check output/ → empty (still working)
- Check memory/2026-03-16.md → shows "fetching images"
- Action: No action. Still working.

**06:30 Heartbeat:**
- Check Michael's control state → STATUS: COMPLETE
- Check output/ → content-briefing-2026-03-16.json present
- Check API → 8 items in content-feed
- Action: Review deliverable, clear WAITING, set STATUS = WORKING to process.

---

## Anti-Patterns to Avoid

❌ **Rapid sessions_send polling** → causes timeouts, blocks agent
❌ **Assuming timeout = broken** → agent may be mid-task
❌ **Checking only one signal** → use HEARTBEAT + files + API together
❌ **Nudging before 1 hour** → let agents finish their work cycles

✅ **File-first checks** → non-blocking, accurate
✅ **API deliverable polling** → confirms completion
✅ **Patience on timeouts** → agent is working, not broken
✅ **Nudge only after 4 heartbeats (1 hour)** → appropriate escalation
