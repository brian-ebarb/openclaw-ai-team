# Lessons Learned

Every rule in this repository exists because something failed first. This is the record.

It is written this way on purpose. A list of best practices proves you read a blog post. A list of
specific failures, and the precise rule each one produced, proves you operated the system.

---

## 1. Route by output, never by method

**Failure (three times, one day).** Tasks that involved a browser were routed to the engineer
because "browser automation is technical." All three outputs were gathered information, not code.

**Rule.** Classify the *deliverable*. If you had to build something to obtain the result, it is
engineering. If the output *is* the result, it is research. The tool used is irrelevant.

**Why it keeps happening.** Method feels like a signal because it is visible. Output type requires
reading the task. The shortcut is always available and always wrong.

---

## 2. A 200 is not evidence

**Failure.** Sources were reported "verified HTTP 200" and accepted. The content did not support
the claim. Separately, HEAD requests returned 403 from bot-blocking and were read as "broken,"
while GET on the same URL returned the real page.

**Rule.** Verification is three steps, all required:

1. `GET` with a browser user-agent.
2. Check the body for keywords that match the *specific claim* — not just that the page loaded.
3. Confirm the on-page date.

`HEAD`-only and status-only are not verification. A 403/202/406 on HEAD from a datacenter IP is
bot-blocking, not proof of failure.

---

## 3. Search-snippet dates are not freshness

**Failure.** Five "current" findings were accepted on the strength of search-result snippet dates.
Spot-checking each actual page: one was four years old, one nineteen months, one seven months,
one three years, one six months.

**Rule.** Freshness is read from the page. A snippet saying "August 8" may be August 8 of a
different year. If you cannot reach the page to confirm the date, the finding is not current.

---

## 4. Reject stale work — do not restore it

**Failure.** An output queue was wiped by a tooling bug. The previous deliverable was restored
byte-for-byte. The previous deliverable was the one that had *already been rejected.*

**Rule.** "Returned to its prior state" is only success if the prior state was good. Restoring
rejected work is a way of making a failed review disappear without doing the work.

**Corollary.** A verification that checks "is the file present and non-empty" cannot distinguish
good work from bad work. It only detects absence.

---

## 5. Verify the *fitness*, not the format

**Failure.** A batch of generated assets was accepted because every file returned `HTTP 200
image/jpeg`. Several were placeholders that conveyed nothing relevant to the task. Every asset
passed the technical check; the output was unusable, and the whole batch had to be discarded.

**Rule.** The question is not "does this file load" but **"would this work for its purpose."** A
technical pass is a precondition, not an acceptance.

Written into the content agent's instructions as a hard gate, including the explicit statement that
"verified 200/image-jpeg" is not an acceptable verification statement.

---

## 6. An event is not a permission

**Failure.** A research phase completed and handed off. The downstream agent observed the handoff
and began the next phase against research that had not yet been delivered. Work had to be stopped
and discarded mid-run.

**Rule.** Two-phase pipelines gate on an explicit message from the orchestrator that carries the
upstream findings. Completion of phase one is not authorization for phase two. Any agent observing
a "phase one done" signal without a "go" message must stop and ask.

---

## 7. A failed request is not an approval

**Failure.** A decision service was unreachable. The calling code had no defined behavior, so the
path continued without a verdict.

**Rule.** Decision tooling fails **closed**. Unreachable, invalid response, timeout — each returns
an explicit failure that the caller must handle. It never returns "proceed." This is enforced in
`scripts/decision-gate.mjs`, not left to the caller's discretion.

---

## 8. Do not go idle while work is still moving

**Failure.** A research agent reported "no results found" and the orchestrator went idle and
dispatched the next phase. The agent was still working; the browser was still in use. Four findings
the agent eventually produced were nearly missed entirely.

**Rule.** Before accepting "zero results," confirm the agent is genuinely finished: its status is
terminal, its last activity stamp is recent, and its last output is complete. "No results yet" and
"no results exist" are different states.

---

## 9. A dormant instruction needs a check, not a memory

**Failure (twice).** A recurring pipeline was deliberately paused. It continued to be dispatched on
scheduled triggers, because the *scheduling* was still live and the pause rule lived only in a daily
log — not in the operating rules that were read before each dispatch.

**Rule.** Before dispatching any recurring task that has an on/off policy, run the dormant check
first. And put the rule in the file that is actually read at dispatch time. A policy that lives
somewhere else is not a policy.

**Deeper point.** The system's own memory had two contradicting statements. Resolving the conflict
in the *permanent operating rules* — not in the log — is what actually fixed it.

---

## 10. Absence of a label is not evidence of a mismatch

**Failure.** An agent flagged a record as "the wrong item" because an external source displayed a
technical name and zero occurrences of the familiar name. The record was correct; the external
source had simply used a different naming convention.

**Rule.** Third parties label things to suit their own constraints. The absence of an expected word
is not evidence that two things differ. Validate identity against your own canonical data, never
against how someone else chose to name the same thing.

This one was a false alarm that cost a full re-work cycle. Recorded because the cost was real.

---

## 11. Conventions in files the runtime does not read are not controls

**Failure.** Agent status was maintained in a workspace file. A platform version retired that file:
the runtime stopped reading it. The convention kept working in the agents' heads while silently
having no effect on scheduling, stall detection, or cross-agent visibility.

**Rule.** For anything load-bearing, verify that the mechanism you rely on is the one the platform
actually consumes — not merely one that used to work. When a platform deprecates a surface, the
documentation has to move too, or every agent follows a rule that does nothing.

---

## 12. Shared configuration is not shared by default

**Failure.** A shared protocol directory was visible to the orchestrator (whose workspace owned it)
but not to any department head. Three agents were expected to follow protocols they could not load.

**Rule.** Declare shared roots explicitly (`skills.load.extraDirs`). Verify by asking each agent to
resolve a shared skill by name, rather than assuming that a directory being present means three
other sessions can see it.

---

## 13. A long-lived process needs an owner

**Failure.** A small local proxy was started manually and died regularly. Each death broke the
browser relay and produced a false "source is unavailable" conclusion. Restarting it by hand became
a recurring chore.

**Rule.** Any long-lived process either gets a supervisor, or gets started on demand by the task
that needs it. A process with neither will be discovered dead at the worst moment, and the failure
will be misattributed to whatever it was supplying.

---

## 14. Report the gaps

Every deliverable in this system carries an explicit statement of what was not done: which sources
were not reachable, which items were dropped, which numbers were below target.

**Why.** A padded report destroys the only signal that tells you whether the system is working.
A short honest report ("3 findings, not 5 — here is what I searched") is more useful than a full one
that quietly lowered its bar.

This is enforced socially, in the review step, and it is the single most important habit in the
whole stack.

---

## What this list is actually for

Read together, these are not fourteen tips. They are one repeated lesson:

**The model will produce plausible output. The system's value is entirely in the layers that
check it.**

Every rule above is a check that did not exist until something got through without it. That is how
the architecture in `docs/architecture.md` got its shape — not designed up front, but accumulated
from specific, documented failures.
