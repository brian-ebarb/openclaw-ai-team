# Architecture

## Design goal

Run a small business's recurring knowledge work — market intelligence, opportunity research, and
marketing content — with AI agents, without ever letting unreviewed output reach the public and
without pretending a model's confidence is evidence.

## Topology

Four agents, each a separate OpenClaw session with its own workspace, model, and skill set.
They do not share memory. They communicate through an explicit agent-to-agent message gate.

| Layer | Component | Owns |
|---|---|---|
| Human | Owner | Approval of anything public. Budget and policy calls. |
| Orchestration | Bob (COO) | Objectives, task sequencing, review, phase gates. |
| Departments | Paul (CTO), Rita (CDO), Michael (CMO) | Engineering, research, marketing respectively. |
| Execution | Local worker (`your-local-worker-model`) | Bounded micro-tasks. One at a time. |
| Decision | the decision model (`/v1/systemone`) | Cheap typed scoring, wrapped by a hardened gate. |

## Why an orchestrator instead of one agent with subagents

A single agent asked to do everything degrades in two specific ways that are hard to see:

1. **It stops verifying.** When one context is responsible for producing *and* checking work,
   checking is what gets skipped under pressure.
2. **It stops being accountable.** There is no second party whose job is to say "this is not good
   enough," so weak output ships.

Separating the orchestrator from the producers creates a structural reviewer. Bob does not
write the content; Bob rejects it. That asymmetry is the whole point.

## Role boundaries are enforced, not encouraged

Each agent's `AGENTS.md` opens with a domain boundary section. Bob's says, in substance:

- **Is the output code, a tool, an automation, or an infrastructure change?** → Paul
- **Is it gathered information, validated data, market intelligence, or a research finding?** → Rita
- **Is it written content, marketing copy, listings, ad creative, or campaign assets?** → Michael

The routing test is on the **output type**, not the method. This matters more than it sounds: a
research task that happens to require a browser is still a *research* task. Routing by method
("it involves a browser, so send it to the engineer") is a documented recurring mistake, and the
rule exists because of it. See `docs/lessons-learned.md`.

`SOUL.md` for each agent states what it must **never** do — write code, perform multi-source
research, or draft campaigns — with an explicit instruction to stop and delegate instead.

## Delegation mechanics

1. The orchestrator writes a business brief: outcome, constraints, quality bar, what evidence is
   required. It deliberately does **not** dictate implementation — model choice, spawn template,
   and rules blocks belong to the receiving agent's own skills.
2. The department head decomposes the work, writes a plan file, and executes or spawns bounded
   micro-tasks.
3. Work returns with claimed evidence.
4. The orchestrator verifies the claim against the evidence before accepting it.

### Phase gates are manual by design

Some pipelines are two-phase: research first, then commercialization, where phase two consumes
phase one's output. These are **gated on an explicit orchestrator message**, not on the first
phase completing.

Automating the gate was tried and failed: the downstream agent saw the upstream handoff and
treated it as implicit permission to begin, starting work against research that did not exist
yet. The fix was to require an explicit go message that carries the upstream findings. A
"completed" event is not a "go" event.

## Concurrency

A single GPU serves the local worker. Exactly one subagent runs system-wide at any moment,
coordinated through a board file with a lock. Detail in `docs/concurrency.md`.

## Control state

Agent status lives in system-owned monitor scratch, not a workspace file. This replaced a
workspace `HEARTBEAT.md` that the runtime no longer reads. Detail in `docs/control-state.md`.

## Decision model

A small non-autoregressive model scores typed questions over supplied evidence in a single pass,
returning probabilities with zero output tokens. It is cheap enough to use as a filter, and it
is wrapped by a deterministic gate so that a mandatory policy failure blocks before the model is
consulted. Detail in `docs/decision-model.md`.

## Failure philosophy

The interesting engineering is not the happy path. Any of these agents can produce
plausible-looking work that is wrong. The system's value comes from the layers that catch that:
the orchestrator's review, the evidence requirements, the deterministic gates, and the written
record of what went wrong before.

That record is `docs/lessons-learned.md`, and it is the most honest artifact in this repository.
