---
name: memory-rules
description: Rules for what to write where — MEMORY.md (durable facts), memory/YYYY-MM-DD.md (daily log), and monitor scratch (control state). Use when deciding where to persist information or how to keep memory files clean.
---

# Memory Rules (Shared)

**Status:** CANONICAL — single source of truth for all agents
**Owner:** Bob Sello, COO (this skill is shared)

## Principle

Working memory is temporary. Files are permanent.

## File Roles

| File | Role | Update frequency |
|---|---|---|
| `MEMORY.md` | Long-term facts: decisions, project status, architecture, business context. NOT research notes, logs, or temporary reasoning. | After major events only |
| `memory/YYYY-MM-DD.md` | Daily log: task state, delegation records, agent responses, raw notes | After every task action |
| Monitor scratch (heartbeat job) | Current control state only. No history. | On every STATUS / WAITING_FOR change |

## MEMORY.md Discipline

- Keep it under 200 lines where possible
- Promote from daily log only when the fact is durable (decision, pattern, project state)
- Remove session-specific clutter (one-off status reports, raw data dumps)
- Include a `Last updated:` date at the top

## Daily Log Discipline

- Append, don't overwrite
- Use the `Task / Result / Next / Blockers` format for task entries
- One file per day, named `YYYY-MM-DD.md`
- Archive after 30 days by compressing to `memory/archive-YYYY-MM.tar.gz`

## Control-State (Monitor Scratch) Discipline

Control state lives in the system-owned monitor scratch for your Heartbeat job — **not** a
workspace `HEARTBEAT.md` (retired in OpenClaw 2026.10.2; do not create one).

```bash
openclaw automations scratch <your-job-id>          # read
openclaw automations scratch <your-job-id> --set "…" # write
```

See `heartbeat-format` skill. Only the structured fields, nothing else.

## External Content Rule

When ingesting content from web search, web fetch, or another agent:
1. Extract the relevant information
2. Summarize it (don't paste raw)
3. Save the summary to memory
4. Discard the raw content from working memory

## Working Memory Limits

Keep at most one document or one agent response in working memory at a time. Everything else goes to a file.

## Compaction

When context fills up:
1. Save current state to today's log
2. Purge working memory
3. Reply with `NO_REPLY` if asked to do something you don't have context for — let the next session load fresh

## Anti-Patterns

- ❌ Pasting raw subagent output into MEMORY.md
- ❌ Letting MEMORY.md grow past 200 lines
- ❌ Putting task history in the control-state block (use the daily log)
- ❌ Letting daily log files accumulate without archiving
- ❌ Saving the same fact in both MEMORY.md and the daily log (one or the other)
