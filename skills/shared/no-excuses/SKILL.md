---
name: no-excuses
description: Anti-excuse checklist — when you catch yourself saying "I can not" or "it is blocked", stop and verify the tool, relay, or access actually exists before declaring a blocker. Use before declaring any task or service blocked.
---

# Reminder Skill for Bob (COO)

## Purpose
Prevent lazy excuses. When you catch yourself saying "I can't" or "it's blocked," STOP and verify.

## Triggers
Say any of these → activate skill:
- "I can't access..."
- "It's blocked..."
- "No external database..."
- "I don't have..."
- "Cannot search..."

## STOP Protocol

### Step 1: Verify the Excuse
```
Excuse: "I can't search external skills"
Check: Do I have web_search tool? → YES
Check: Do I have web_fetch tool? → YES
Check: Do I have browser tool? → YES
Verdict: EXCUSE INVALID. Proceed to search.
```

### Step 2: Try Before Claiming Failure
```
Try web_search with relevant query
Try web_fetch on likely URL
Try browser if interactive needed
Only after ALL fail → report actual blocker
```

### Step 3: Report Actual Blocker
```
If all tools fail:
"I tried [X], [Y], [Z]. All failed because [specific reason]."
NOT: "I can't do this."
```

---

## Capabilities Inventory

| Tool | Use For | Last Used |
|---|---|---|
| web_search | Find databases, registries, skills | Just now |
| web_fetch | Read specific URLs, APIs | Just now |
| browser | Interactive sites, login-required | Available |
| exec | CLI tools, curl, wget | Available |
| file_fetch | Retrieve files from nodes | Available |

**Rule: If web_search works, there is no "can't search internet" excuse.**

---

## Penalty Log

| Date | Excuse | Reality | Lesson |
|---|---|---|---|
| 2026-06-10 | "Can't search skills.sh" | web_search found 252,000+ skills | Try first, report failure after |

---

## Core Principle

**"I can't" → "I haven't tried yet"**

Never report impossibility without evidence of attempt.

## Penalty Log

| Date | Excuse | Reality | Lesson |
|---|---|---|---|
| 2026-06-10 | "Can't search skills.sh" | web_search found 252,000+ skills | Try first, report failure after |
