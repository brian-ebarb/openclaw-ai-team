# Decision Model and the Hardened Gate

## What the decision model is

The decision model is a small **decision** model — not a chat model. You give it a *state* (the evidence) and
a schema of typed questions, and it returns scored answers in **one non-autoregressive pass**.

Operationally that means:

- **Zero output tokens.** You pay for input only, which makes it dramatically cheaper than
  asking a generative model the same question.
- **No prose.** It cannot explain itself. It returns numbers.
- **Deterministic shape.** The answer comes back in the schema you defined.

It is served by Ollama at `/v1/systemone`, which is a distinct API from `/v1/chat/completions`.
Sending a chat-style request to it fails.

### Three question types

| Type | Criteria shape | Returns |
|---|---|---|
| `noul` | optional `{true, false}` descriptions | probability the answer is true |
| `choice` | 2–26 options mapped to descriptions | chosen option, per-option probabilities, confidence |
| `score` | 2–26 ordered levels | probability-weighted level, legend, per-level probabilities, confidence |

`confidence` measures how *concentrated* the probabilities are. It is **not** the probability that
the answer is correct. Treating those as the same thing is the most common misinterpretation.

## Where it belongs, and where it does not

**Good fit:** explicit go/no-go, classification, routing, policy checks, and scoring against
stated criteria — any decision where the criteria can be defined up front.

**Bad fit:** open-ended conversation, writing, synthesis, architecture, or debugging. If the task
requires explanation or creativity, it is the wrong tool.

**Filtering:** it is cheap enough to use as a pre-filter before spending a larger model's tokens —
for example, scoring candidate items against objective requirements first.

## The hardened gate

A decision model is still a model. Asking it "should we approve this?" and trusting the answer puts
policy enforcement inside a probabilistic system.

The hardened gate moves the non-negotiable rules **outside** the model:

```
1. MANDATORY BLOCK   — if a mandatory gate has failed, return BLOCK.
                       The model is never called.
2. DECISION CALL     — otherwise, ask the decision model via its documented interface.
3. EVIDENCE RULE     — if evidence is insufficient, return ESCALATE. Never APPROVE.
4. FAIL-CLOSED       — if the decision service is unreachable or returns an invalid
                       response, return ESCALATE with source="fallback".
                       A failed request is never an approval.
```

Every result carries an explicit `source`:

| `source` | Meaning |
|---|---|
| `deterministic` | Blocked by rule, before any model was consulted |
| `model` | A real model decision |
| `fallback` | The model could not be used; escalate |

That attribution is the point. A reviewer can always see whether a verdict came from policy, from
the model, or from a failure.

### Why binary is not enough

A `noul` question returns a probability of *true*. It cannot express "I do not know."

The pattern that works is to ask **two** questions:

1. `approve` — should this proceed?
2. `sufficient_evidence` — is there enough documented evidence to decide at all?

Then interpret:

| `sufficient_evidence` | `approve` | Verdict |
|---|---|---|
| high | high | **APPROVE** |
| high | low | **BLOCK** — a clean "no" |
| low | *anything* | **ESCALATE** — unknown is not a no |

The distinction between *low approval with high evidence* (a confident reject) and *low approval
with low evidence* (a genuine unknown) is the whole reason the second question exists. Collapsing
them means treating "we cannot tell" as "no," which is how a system quietly refuses to escalate.

## Integration in this stack

The gate is a single script (`scripts/decision-gate.mjs`) that wraps the decision client
(`scripts/decision-decide.mjs`). It is wired into every agent's instructions for anything that gates a
safety-critical outcome: publish, spend, launch, deploy, purchase.

The rule stated in every agent's instructions is unambiguous: **The decision model is an added capability.
It does not replace the primary model, the local worker, the delegation hierarchy, or the
single-subagent constraint.**
