# ADR-0001: One codebase, config-driven — not two forks

Status: Accepted (2026-12-28)

## Context

This stack runs recurring knowledge work for more than one line of business — separate product
lines, each with its own channels, listings, and audiences. The obvious first move is a fork: copy
the working setup, rename a few things, and tune the copy per business.

Forks rot. Every fix made in one copy has to be noticed and re-made in the other, and there is no
mechanism that tells you the copies have drifted. The failure modes that shaped this repository
(`../lessons-learned.md` §9, §11) share one root: **a rule that lives in a copy no runtime reads is
not a rule.** A second fork is a second copy of every rule, and nothing in the platform checks
whether they still agree.

The system already separates *work* from *identity*: agents run as separate sessions with separate
workspaces (`../architecture.md`), and model choice, roles, and per-business differences are all
expressed as configuration — the sanitized example in `config/openclaw.example.json` uses
placeholders for every business-specific value.

## Decision

Keep **one** codebase. Business differences — the business tabs, the seed data, the channel and
provider details — are configuration, not copies of the operating structure. The generic
operating model in `agents/*/`, `skills/`, `scripts/`, and `docs/` never contains a business
name; anything business-specific lives in a config value or a seed file that a deployment owns.

This repository is the sanitized form of that single codebase: every business-specific value has
been replaced with a placeholder, which is exactly what `scripts/sanitize-config.mjs` enforces
before publication.

## Consequences

- One place to fix a bug, one place to improve a protocol. Drift between deployments becomes a
  config diff, not a merge exercise.
- Adding a business is a config + seed task, not a copy-and-edit task. The cost of onboarding a
  second line is honest and small.
- The discipline is load-bearing and easy to break: it only holds if nothing in the shared
  structure grows a hardcoded business name. `sanitize-config.mjs` is the mechanical check; the
  review step is the human one.
- Trade-off: a single shared surface means a bad change reaches every deployment. That is the same
  argument the whole repo makes for review gates — accept the shared surface, pay the review cost.
