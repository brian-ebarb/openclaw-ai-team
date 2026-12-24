# Agent Accountability Framework
**Effective:** 2026-04-22
**Owner:** Bob Sello (COO)
**Review:** After every delegation cycle

## The Failures That Triggered This

1. **Web page build (Apr 21-22, 2026):** Paul wrote 5 analysis scripts over 8+ hours. Never executed. I read his files 4 times instead of resetting him or doing it myself.
2. **Feature fix (Mar 13, 2026):** Paul got stuck in analysis. I never checked his deliverables.

Root cause: **I confuse "understanding the problem" with "fixing the problem."**

---

## Delegation Rules (Hard Rules)

### Rule 1: 60-Minute Hard Stop
If any agent status is WORKING for >60 minutes with no file deliverable:
- **Action:** Send `/compact` + wake message immediately
- **Action:** If still no deliverable after 15 more minutes → Report to the owner "Agent stalled, need intervention"
- **Enforcement:** Write `STALL_WARNING` to the agent's monitor scratch after 60min, `STALL_ESCALATE` at 75min (there is no HEARTBEAT.md file — retired 2026.10.2; see `heartbeat-format`)

### Rule 2: No Acceptable Status Except "Done"
When an agent reports status, only these are acceptable:
- `[Deliverable] saved to [path]`
- `[Post/Page] updated and verified`
- `$variable` = expected value (for code)
- **NOT acceptable:** "Working on it", "Almost done", "Found an issue", "Need to check"

### Rule 3: Stop Reading, Start Acting
After identifying what needs to be done:
- Maximum 2 file reads for context
- Then EXECUTE or DELEGATE with exact expected output
- Never read >3 files from the same agent without producing a result

### Rule 4: Session Reset Protocol
When an agent produces 2+ analysis artifacts (scripts, notes, maps) with no live change:
1. Send `/compact` + "Your task: [exact single deliverable]. No analysis. Just execute."
2. Set STATUS = WAITING
3. If agent produces another analysis file → Report to the owner immediately

### Rule 5: Self-Check Before Reporting
Before telling the owner "progress update", verify:
- [ ] Did something actually get saved/updated/deployed?
- [ ] Can I prove it with a path/screenshot/log?
- [ ] Is this information the owner needs to know, or am I just talking?

If any checkbox is unchecked → DO NOT REPORT. Go do the work instead.

---

## HEARTBEAT Enforcement

Every heartbeat must check:
1. If STATUS = WAITING → Run completion detection (read agent HEARTBEAT, check for deliverables)
2. If agent HEARTBEAT age >60min and status WORKING → Apply Rule 1
3. If HEARTBEAT_CHECKS >= 4 → Apply Rule 4 (reset + re-delegate)

---

## Lessons From the Web Page Build

| Failure | Prevention |
|---------|-----------|
| Paul wrote 5 scripts, 0 pushed | Rule 4: Reset after 2 scripts |
| I read Paul's files 4 times | Rule 3: Max 2 reads, then execute |
| "Almost done" accepted as status | Rule 2: Only "saved/updated/verified" |
| 8 hours with no live change | Rule 1: 60-min hard stop |

---

## Signatures
Bob Sello, COO: `2026-04-22T10:49:42Z`
