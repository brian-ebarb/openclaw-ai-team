# ADR-0006: Docs and reasoning live with the code; every rule cites the failure that produced it

Status: Accepted (2026-12-28)

## Context

This repository's stated purpose is to be reviewed — by a hiring manager, by a future maintainer,
by an AI agent picking up the stack cold. Two ways to fail at that:

1. Reasoning scattered away from the artifact (private notes, chat history, a memory file no
   reader can see). The structure then looks arbitrary, and a reviewer cannot tell a considered
   design from an accident.
2. Documentation that lists best practices without provenance. A list of tips proves you read a
   blog post. The intro of [`../lessons-learned.md`](../lessons-learned.md) states the alternative:
   specific failures, and the precise rule each one produced, prove you operated the system.

The repository already commits to the first half — the "Why this exists" section of the
[`README`](../../README.md) says the interesting part is the failure modes, not the agent text — and
the lessons file commits to the second half. What was missing was making the pairing a rule rather
than a tone.

## Decision

Docs and reasoning live **with** the code, in this repository, next to what they govern:

- Architecture decisions get an ADR in `docs/adr/` (this directory) — forces, decision,
  consequences.
- Operational rules get an entry in [`../lessons-learned.md`](../lessons-learned.md) that names the
  failure and the rule it produced.
- Enforceable rules get code (`scripts/decision-gate.mjs`) plus a test, not just prose.

No rule is added without a cited failure or a stated force. No load-bearing mechanism lives only
in a surface the runtime does not read (the lesson behind `../control-state.md`).

## Consequences

- A reviewer can trace any rule here to the event that forced it. The record is the argument.
- Every documentation change is reviewable in the same diff as the code it describes — the docs
  cannot silently drift, because CI checks that the relative links resolve
  (`.github/workflows/docs-link-check.yml`).
- Cost: writing this way is slower than writing tips. Accepted deliberately; a cited failure is
  harder to invent than a platitude, which is exactly why it carries weight.
- Trade-off: the repo documents a real operating system, so sanitization discipline is permanent —
  structure and reasoning publish, business specifics never do. That is what
  `scripts/sanitize-config.mjs` and the review step exist to enforce.
