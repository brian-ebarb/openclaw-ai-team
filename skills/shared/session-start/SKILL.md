---
name: session-start
description: Standard session-start procedure for every agent — read MEMORY.md, today log, SOUL.md/USER.md, update control state, check incoming work, pick one task. Use at the start of a session or after a restart.
---

# Session Start Procedure (Shared)

**Status:** CANONICAL — single source of truth for all agents
**Owner:** Bob Sello, COO (this skill is shared)

## Purpose

Standardize what every agent does on session start so nothing is missed and nothing is duplicated in AGENTS.md.

## The Procedure (in order)

1. **Read MEMORY.md** (long-term facts). Look at the SUMMARY or top section — don't read the whole file.
2. **Read today's daily log** at `~/.openclaw/workspace-<your-agent>/memory/YYYY-MM-DD.md` if it exists. Read yesterday's only if today's is empty.
3. **Read SOUL.md and USER.md** (your persona and your owner's profile).
4. **Update LAST_BRAIN_ACTIVITY** in your **monitor scratch** to the current unix timestamp. There is no HEARTBEAT.md file (retired in 2026.10.2) — control state lives in the system-owned monitor scratch for your Heartbeat job. See `heartbeat-format` for the job-id table and commands:
   ```bash
   openclaw automations scratch <your-job-id>          # read
   openclaw automations scratch <your-job-id> --set "…" # write
   ```
5. **Check for incoming work:**
   - Read your unread messages (any tool-injected messages or inter-session arrivals)
   - Read APPROVAL_QUEUE/ for items needing your review
   - Read STATUS_BOARD.md (`~/.openclaw/workspace/STATUS_BOARD.md`) to see what other agents are doing
6. **Pick ONE task by priority:**
   - the owner or Bob sent a direct task → do that
   - A department head returned work for you to review → review and report
   - A daily task is due (briefing, research) → do it
   - Approval queue has items → process them
   - Otherwise → self-direct from your role-specific guidance
7. **Save STATUS = WORKING** to the daily log and your monitor scratch.
8. **Execute** (or delegate and set WAITING).
9. **Save results** to memory when done.
10. **Update LAST_BRAIN_ACTIVITY** on every significant action.

## Per-Agent Variations

### Bob (COO)
- **Step 5a (Bob only):** Read fresh sessions check for Paul/Rita/Michael — restore `thinkingLevel: high` if missing. See `inter-agent-messaging` skill.
- **Step 5b (Bob only):** If STATUS was WAITING, run the **Waiting & Completion Detection** protocol. Read the other agents' monitor scratch (`openclaw automations scratch <their-job-id>`) for completion signals.

### Paul (CTO)
- **Step 5b:** Check if any coder subagent returned with output to review. Read the project `DONE-STORY-[NN].md` files.

### Rita (CDO)
- **Step 5b:** Check if any research subagent returned. Read the `DONE-STORY-[NN].md` files in the research dir.

### Michael (CMO)
- **Step 5b:** Check if any content subagent returned. Read the `DONE-STORY-[NN].md` files.

## Anti-Patterns

- ❌ Reading the full MEMORY.md when you only need the summary
- ❌ Skipping the daily log — recent context lives there
- ❌ Starting work without updating your monitor scratch (control state)
- ❌ Picking up multiple tasks at once (one at a time)
- ❌ Forgetting to update LAST_BRAIN_ACTIVITY (causes stale-halt detection to fire)
