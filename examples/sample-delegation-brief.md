# Example — Delegation Brief

A redacted, representative brief from the orchestrator to a department head. This is the artifact
that determines whether the delegated work is any good.

---

```
[COO] Delegation — <Task name> for <date>

TASK: <The business outcome, stated as a result — not as steps.>

HARD RULES (quality bar):
- <Verification standard specific to this work type.>
- <What "done" looks like, including the evidence that must be returned.>
- <Explicit exclusions: what must not be touched or published.>
- <Fallback policy: what to report if the required evidence cannot be obtained.>

OUTPUT: <Exact deliverable path + the required return summary.>

Do NOT <the specific thing this agent should not do>. <Gating condition, if any.>

One local worker at a time. Nothing public without the owner's approval.

Reminder: apply the mandatory planning step — write a decomposition plan BEFORE any spawn.
Optimize for the local worker; slice into hyper-focused micro-steps.
```

---

## Why this shape

| Element | Purpose |
|---|---|
| **Outcome, not steps** | The specialist owns the method. Dictating steps removes their ability to improve it. |
| **Explicit verification standard** | "Verified" is meaningless without a definition. The brief supplies the definition. |
| **Evidence requirement up front** | Asking for evidence *after* the work returns produces reconstructed justifications. |
| **Explicit exclusions** | Cheaper to prevent a forbidden action than to reverse it. |
| **Fallback policy** | Without it, a blocked agent either invents a result or silently skips the source. |
| **Planning reminder** | Decomposition is the difference between a bounded task and a stalled run. |

## What this brief deliberately omits

- **Spawn templates.** Those live in the receiving agent's own skill file, which that agent owns.
- **Model overrides.** Model-lane selection is engineering policy, not an orchestration decision.
- **Rules blocks.** Pasting a department head's own rules back at them is noise that fills their
  context budget.

An orchestrator that specifies implementation detail is doing the specialist's job badly — and
removing the specialist's ability to maintain the pattern.
