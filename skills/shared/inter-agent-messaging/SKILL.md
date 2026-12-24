---
name: inter-agent-messaging
description: Canonical inter-agent messaging convention using sessions_send with sessionKey="agent:<name>:main", message prefixing, and timeout guidance. Use before messaging Paul, Rita, or Michael, or any cross-agent send.
---

# Inter-Agent Messaging (Shared)

**Status:** CANONICAL — single source of truth for all agents
**Owner:** Bob Sello, COO (this skill is shared)

## Purpose

Standardize how agents send messages to each other so the syntax is consistent and the timeout pitfalls are understood.

## The ONE Rule: Use sessions_send with sessionKey

```bash
sessions_send sessionKey="agent:<agent>:main" message="[<Your Name>, <Your Role>] - <message>"
```

**DO:**
- ✅ Use `sessionKey` (e.g. `agent:paul:main`, `agent:rita:main`, `agent:michael:main`)
- ✅ Prefix every message with `[<Name>, <Role>]` so the recipient knows who sent it
- ✅ End with a clear action: completion, blocker, or question

**DON'T:**
- ❌ `agentId` — does not exist
- ❌ Pasting raw subagent output into a sessions_send (send a file path instead)
- ❌ Send messages to dormant sessions without checking they're alive first

## The Send-Side Timeout (CRITICAL)

`sessions_send` ALWAYS times out on the sending side. **The timeout is noise, not signal.**

- Timeout does NOT mean: the message failed, the agent is idle, the agent is stalled
- Timeout DOES mean: the gateway took >10s to acknowledge the send

**After sending to Paul/Rita/Michael:**

1. Wait at least 60 seconds
2. Check `sessions_history` to verify the actual recipient state
3. Look for `stopReason: stop` as the true completion signal
4. If their last `stopReason` is `toolUse` — they're still working, wait longer

**NEVER assume an agent is stalled just because sessions_send timed out.**
**NEVER declare an agent done without checking sessions_history.**

## The Completion Protocol

When you complete a task delegated by Bob, send a completion message:

```bash
sessions_send sessionKey="agent:bob:main" message="[<Your Name>, <Your Role>] - TASK COMPLETE: [what was built]. [What's ready and where]. [Any decisions needed from the owner]. [What's next if anything]."
```

If blocked:
```bash
sessions_send sessionKey="agent:bob:main" message="[<Your Name>, <Your Role>] - BLOCKED: [what's blocking]. [What you need to continue]."
```

## ONE Send Per Task — No Duplicate Deliveries (added 2026-10-13)

**Send the deliverable ONCE.** Do not follow a completion `sessions_send` with a second
"delivered / here's a summary of what I sent" acknowledgement message. The second message is
pure noise: it duplicates the result, inflates the recipient's inbound queue, and is the root
cause of the "repeated department-head deliveries" observed in Tests 6–8 (each task produced
2 inbound messages: the result + a redundant confirmation turn).

**Rules:**
- ✅ ONE `sessions_send` per task → the deliverable (with prefix, evidence, and any blocker).
- ❌ Do NOT send a separate "Result delivered to agent:bob:main…" or "Delivered. …" message.
- ❌ Do NOT re-send the same result because you were unsure the first send landed;
  `sessions_send` returning `no_reply`/timeout is **noise**, not a failed delivery (see below).
- ✅ If a prior send contained an error (e.g. an empty/`placeholder` body), send the correct
  message ONCE and say plainly "disregard the previous message" — do not also send a summary of it.

## Bob's Reading Discipline

Bob is the message hub. He:
- Reads all agent responses in his session
- Routes questions back to the right agent
- Synthesizes multi-agent outputs into a single report to the owner

If a non-Bob agent receives a message from another non-Bob agent, that's a routing mistake — forward it to Bob.

## Fresh Sessions / Thinking Mode (Bob only)

When Paul or Rita's session is missing `thinkingLevel: high`:

1. Read `~/.openclaw/agents/<agent>/sessions/sessions.json`
2. If `"thinkingLevel": "high"` is not at the root of their session object, restore it:
   ```bash
   sessions_send sessionKey="agent:<agent>:main" message="/thinking high"
   sessions_send sessionKey="agent:<agent>:main" message="[<Your Name>, <Your Role>] - Thinking mode restored. Stand by for tasks."
   ```
3. Re-check the sessions.json to confirm `thinkingLevel` updated
4. Only then delegate new work

## Approval Queue Discipline

- All external-facing content goes to `~/.openclaw/workspace-<agent>/APPROVAL_QUEUE/` first
- Bob is the gatekeeper to the owner's review
- **NEVER overwrite another agent's work in APPROVAL_QUEUE — read their workspace first**

## Anti-Patterns

- ❌ Using `agentId` (doesn't exist)
- ❌ Believing the send-side timeout means failure
- ❌ Sending raw subagent output via sessions_send
- ❌ Skipping the `[<Name>, <Role>]` prefix
- ❌ Editing APPROVAL_QUEUE files from another agent's workspace
