# Delegation Model

## The routing test

Before any delegation, the orchestrator answers three questions. The test is on the **output**,
never on the method used to produce it.

1. **Is the output code, a tool, an automation, or an infrastructure change?** → CTO
2. **Is the output gathered information, validated data, market intelligence, or a research finding?** → CDO
3. **Is the output written content, marketing copy, ad creative, or campaign assets?** → CMO

### Why the method is explicitly excluded

Three separate failures produced this rule, all on the same day, all the same shape: a task that
*smelled* technical was routed to the engineer.

| Task | Wrong route | Correct route | Why |
|---|---|---|---|
| Pull records from an authenticated dashboard | CTO | CDO | The output is data. A browser is a means. |
| Score candidate items against a quality framework | CTO | CDO | The output is an analysis. |
| Read authenticated pages for item specifics | CTO | CDO | The output is findings. |

The heuristic to keep: **if you had to build something to get the data, it is engineering. If the
output is the data itself, it is research.** Everything else is a rationalization.

## What the orchestrator does and does not do

**Does:** set objectives, sequence work, decide who owns an outcome, review returned work, hold
phase gates, escalate genuine policy or spend decisions to the owner.

**Never does:** write code or scripts, perform multi-source research, decompose engineering work
into stories, draft marketing copy, or dictate implementation detail (which model, which spawn
template, which rules block) to the receiving agent.

That last constraint is deliberate. Implementation patterns live in each agent's own skills, which
that agent owns and maintains. An orchestrator that dictates spawn syntax is doing the specialist's
job badly and removing their ability to improve it.

## Brief structure

A delegation brief carries:

1. **Outcome** — the business result, not the steps.
2. **Constraints** — read-only vs. write, what must not be touched, budget limits.
3. **Quality bar** — including the specific verification standard for the work type.
4. **Evidence required** — what the agent must return so the claim can be checked.
5. **A pointer to the relevant skill**, if one exists, rather than restating it.

It does not carry spawn templates, model overrides, or rules blocks.

## Phase gates

Two-phase pipelines — research, then commercialization — are gated on an explicit message from
the orchestrator, carrying the upstream findings.

**An explicit gate, because an implicit one was tried:**

- Research phase completes and hands off.
- The commercialization agent observed the handoff and began work.
- The research it was meant to build on had not been delivered yet.
- Output was produced against nothing, and had to be discarded mid-run.

The rule that came out of it: **a completion event is not a permission event.** The gate requires
a message that says "go" and attaches the evidence.

### Halting

A halt stops *both* phases immediately, not just the downstream one. A "standby" state and a
"halt" state are different things:

- **STANDBY** — do not begin phase two until you receive a go.
- **HALTED** — do not perform any work at all, including phase one.

Conflating the two means the upstream phase keeps running after a stop order, which defeats the
stop.

## Reviewing returned work

The orchestrator reviews for:

- **Claim versus evidence.** Does the cited source actually support the stated conclusion?
- **Freshness.** Is the source inside the required window, checked on the page rather than in a
  search snippet?
- **Scope.** Did the agent stay inside its lane, or silently do someone else's job?
- **Honesty.** Were gaps reported, or was the report padded to hit a number?

A report that cannot be substantiated is returned, not accepted. A completion message is a claim,
not a result.

## Decision ownership

The orchestrator owns operating mechanics. The owner owns approval of anything public, any spend,
and genuine policy calls.

Operational decisions that belong to the orchestrator, not the owner:

- sequencing and re-sequencing work
- when to require a second search pass
- how to route a degraded result
- whether a finding is categorized as current or monitoring

Escalating those upward is a failure mode in its own right: it turns the orchestrator into a
message relay and burns the owner's attention on questions that were already delegated.
