# Examples

This directory holds **redacted** sample outputs, so a reviewer can see what the system actually
produces without exposing business data.

## What belongs here

| File | Shows |
|---|---|
| `sample-research-briefing.md` | A daily research deliverable with per-item evidence |
| `sample-delegation-brief.md` | How work is specified to a department head |
| `sample-verification-log.md` | What "verified" looks like when it is recorded, not claimed |

## Running the decision-gate demo

`decision-gate-demo.mjs` runs the hardened gate (`scripts/decision-gate.mjs`) through four
scenarios — deterministic block, approval, escalate-on-insufficient-evidence, and fail-closed
fallback — with a temporary fake decision helper. No model, no network:

```bash
node examples/decision-gate-demo.mjs
```

It prints a results table and exits 0 only when all four outcomes match expectation.

## What must NOT go here

- Customer names, contact details, or account identifiers
- Internal pricing, margin, or supplier terms
- Session transcripts
- Anything sourced from a private group or authenticated page that the reader could not verify

Redact first, then review the redaction. The most common privacy leak in a portfolio repository is
a "sample" that was never actually read before committing.

## Why include examples at all

An architecture document proves you can structure a system. A sample output proves the system runs
and produces something a person would use. Together they answer the only two questions a reviewer
actually has:

1. Does this person understand how to build it?
2. Has this person actually built it?
