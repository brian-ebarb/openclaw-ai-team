# ADR-0004: Safety gates must be deterministic, outside the model

Status: Accepted (2026-12-28)

## Context

The stack uses a decision model — a small non-autoregressive scorer at `/v1/systemone`, zero output
tokens — to answer typed go/no-go questions cheaply (`../decision-model.md`). The temptation is
the obvious one: ask the model "should we approve this?" and trust the answer.

That puts policy enforcement inside a probabilistic system. A decision model is still a model;
it produces plausible output regardless of what the evidence actually says. The record already
contains the specific failure that forbids it: `../lessons-learned.md` §7 — a decision service was
unreachable, the calling code had no defined behavior, and the path **continued without a verdict**.
A failed request became a silent approval.

A binary `noul` question makes the problem worse: it returns a probability of *true* and cannot
express "I do not know." Treating "we cannot tell" as "no" makes the system quietly refuse to
escalate; trusting the raw number makes it quietly approve.

## Decision

The non-negotiable rules live **outside** the model, in code — `scripts/decision-gate.mjs`:

1. A failed **mandatory** gate returns `BLOCK` before the model is ever called.
2. Insufficient evidence returns `ESCALATE`. Never `APPROVE`.
3. An unreachable or invalid decision service returns `ESCALATE` with `source: "fallback"`.
   A failed request is never an approval.

Every verdict carries an explicit `source` (`deterministic` / `model` / `fallback`) so a reviewer
can always see whether a decision came from policy, from the model, or from a failure. Two questions
are asked — `approve` and `sufficient_evidence` — so a confident reject is distinguishable from a
genuine unknown. The gate is tested (`tests/decision-gate.test.mjs`) and demonstrable end-to-end
without any model (`examples/decision-gate-demo.mjs`).

## Consequences

- No persuasive model answer can override a mandatory block; the block happens first, in code.
- Failures are attributable and fail-closed. "The gate was down" can never masquerade as "the gate
  said yes."
- The gate is wired into every agent's instructions for anything that gates a safety-critical
  outcome: publish, spend, launch, deploy, purchase.
- Trade-off: the deterministic layer must be written, tested, and maintained like any other code —
  it cannot be updated by editing a prompt. That is the point: a rule that can be edited by
  persuasion is not a control.
