---
name: bob-agent-monitor
description: Bob COO monitoring protocol for delegated work — systematically check department-head progress from control state and completion markers instead of passively waiting. Use during WAITING heartbeat cycles or when asked to check on an agent.
---

# Agent Monitor Skill for Bob Sello

## Purpose
When Bob delegates work to department heads (Paul, Rita, Michael), he must actively monitor their progress — not just wait passively for completion messages. This skill provides a systematic checking protocol.

## Triggers
- STATUS is WAITING in HEARTBEAT.md
- Heartbeat check cycle (every 15 minutes)
- User explicitly asks to check on an agent
- HEARTBEAT_CHECKS >= 2 without agent status change

## Monitoring Protocol

### Step 1: Read Your HEARTBEAT.md
Check:
- WAITING_FOR field (who you're waiting on, what task)
- DELEGATED_AT timestamp
- HEARTBEAT_CHECKS count

### Step 2: Read Their HEARTBEAT.md
Check their status:
- Paul: `~/.openclaw/workspace-paul/HEARTBEAT.md`
- Rita: `~/.openclaw/workspace-rita/HEARTBEAT.md`
- Michael: `~/.openclaw/workspace-michael/HEARTBEAT.md`

Look for:
- STATUS: WORKING = still active
- STATUS: IDLE = may be finished or stalled
- CURRENT_PROJECT or ACTIVE_TASK = what they're working on
- WAITING_FOR = if they're blocked on something

### Step 3: Check Their Recent Memory
Read their latest memory file:
- `~/.openclaw/workspace-*/memory/YYYY-MM-DD.md`

Look for:
- Task completion entries
- Error/stuck reports
- Deliverable summaries

### Step 4: Check for DONE.md (Paul's coding tasks)
For Paul's engineering work:
- `ls ~/workspace-paul/projects/*/DONE.md`

If DONE.md exists for the project → task is likely complete.

### Step 5: Decision Logic

**Their STATUS is IDLE + DONE.md exists or memory shows complete:**
→ They finished. Send yourself a summary, clear WAITING state, set STATUS = WORKING to process results.

**Their STATUS is IDLE + no DONE.md + memory silent:**
→ Likely stalled. If HEARTBEAT_CHECKS >= 4 (1 hour), send a nudge message.

**Their STATUS is WORKING + project changed:**
→ They transitioned to new work. If it's not your task, send a priority reminder.

**Their STATUS is WORKING + same project:**
→ Still in progress. No action needed. Continue monitoring.

**Their STATUS shows different project than your task:**
→ They may have deprioritized your work. Send a priority reminder immediately.

### Step 6: Update Your HEARTBEAT.md
After every check:
- Increment HEARTBEAT_CHECKS by 1
- Update LAST_BRAIN_ACTIVITY to current timestamp
- Keep WAITING_FOR accurate
- Save state

## Nudge Message Template
```
sessions_send sessionKey="agent:*:main" message="[Bob Sello, COO] - Status check on [task]: are you still working on this? If complete, send me a summary. If blocked, tell me what you need. If deprioritized, confirm the new priority."
```

## Escalation Thresholds
- HEARTBEAT_CHECKS >= 4 (1 hour): Send nudge
- HEARTBEAT_CHECKS >= 8 (2 hours): Report to the owner if no response
- STATUS mismatch (your task vs their project): Immediate priority reminder

## Key Principle
Active monitoring beats passive waiting. Check their actual work state, not just your own WAITING status.
