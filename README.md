# OpenClaw AI Team — Multi-Agent Business Operations Stack

A **4-agent AI team** that runs real small-business operations: daily market intelligence,
opportunity research, and marketing content — under human approval gates, with deterministic
safety checks enforced in code rather than trusted to a model.

Built on [OpenClaw](https://docs.openclaw.ai) with local Ollama inference.

> **About this repo:** this is the real setup I built and operate for my own small e-commerce business, sanitized for publication — credentials, business data, and private memory removed. The structure is the artifact; the names are the ones the agents actually use.

---

## Why this exists

Most "AI agent" demonstrations are a single chatbot with a long system prompt. That is not an
operating structure. It has no role separation, no accountability, and no way to stop bad work
from reaching the public.

This repo documents an actual AI *org chart* — and the failure modes that shaped it.

The interesting part is not that agents can produce text. It is that:

- **Roles are separated and enforced.** The orchestrator decides *what* and *who*; it never
  implements. Engineering, research, and marketing each own their own lane and their own skills.
- **Delegation is bounded.** Tasks are decomposed, one subagent runs system-wide (a single GPU),
  and the orchestrator gates phase transitions manually rather than letting agents self-trigger.
- **Verification is architectural, not aspirational.** Every delegated deliverable is checked
  against its claimed evidence before it is accepted. A completion message is not proof.
- **Safety rules live outside the model.** A hardened gate blocks on mandatory failures *before*
  the decision model is ever called, so a persuasive model answer cannot override policy.
- **Failure is documented, not hidden.** `docs/lessons-learned.md` records each real failure and
  the rule it produced.

---

## Architecture

```
                        ┌───────────────────────────────┐
                        │        Owner / CEO      │
                        │   approves anything public    │
                        └───────────────▲───────────────┘
                                        │ approval gate
                        ┌───────────────┴───────────────┐
                        │      BOB — COO (Orchestrator) │
                        │  decides WHAT / WHO, never HOW │
                        └───┬───────────┬───────────┬───┘
                            │           │           │
              ┌─────────────▼──┐  ┌─────▼──────┐  ┌─▼─────────────┐
              │ PAUL — CTO     │  │ RITA — CDO │  │ MICHAEL — CMO │
              │ engineering    │  │ research   │  │ content/mktg  │
              └────────┬───────┘  └─────┬──────┘  └─────┬─────────┘
                       │                │               │
                       └────────────────┼───────────────┘
                                        │ bounded micro-tasks
                              ┌─────────▼──────────┐
                              │  LOCAL WORKER      │
                              │  (your model)      │
                              │  ONE AT A TIME     │
                              │  (GPU board lock)  │
                              └─────────┬──────────┘
                                        │
                              ┌─────────▼──────────┐
                              │  DECISION MODEL    │
                              │  (optional)        │
                              │  0 output tokens   │
                              │  + hardened gate   │
                              └────────────────────┘
```

Full detail: [`docs/architecture.md`](docs/architecture.md) ·
Diagram source: [`docs/diagrams/architecture.md`](docs/diagrams/architecture.md)

---

## The agent team

| Agent | Role | Responsibility |
|---|---|---|
| **Bob Sello** | COO — Orchestrator | Decides what happens and who does it. Reviews and gates all delegated work. Never implements. |
| **Paul Pythonmaker** | CTO — Engineering | Architecture, code, infrastructure, technical feasibility. |
| **Rita Researcher** | CDO — Research | Evidence gathering, verification, market analysis. |
| **Michael Marketmaker** | CMO — Marketing | Content, campaigns, copy, social. |

**Model choice is yours.** The example config uses placeholder model names
(`your-orchestrator-model`, `your-local-worker-model`, and so on) because model
landscapes move faster than repositories. Any capable chat model can fill any role —
including using a single model for all four agents. What matters is the structure:
distinct workspaces, distinct instructions, and an orchestrator that reviews rather
than produces. See [`config/README.md`](config/README.md) for how model assignment maps
to roles.

Agents run as **separate sessions with separate workspaces** and communicate through an
explicit agent-to-agent messaging gate — not by sharing memory.

---

## Design decisions worth reading

These are the parts a hiring manager should skim first:

| Document | What it demonstrates |
|---|---|
| **[`docs/lessons-learned.md`](docs/lessons-learned.md)** | **Start here.** Every real failure this system produced, and the rule it forced. Shows engineering judgment rather than tool familiarity. |
| [`docs/delegation-model.md`](docs/delegation-model.md) | Role boundaries, the output-type routing test, and why phase gates are manual. |
| [`docs/concurrency.md`](docs/concurrency.md) | Single-GPU serialization, the board-lock protocol, and the zombie process rules. |
| [`docs/local-failover.md`](docs/local-failover.md) | When a cloud model hits a limit, how every agent fails over to the local worker — and where the lock belongs if it contends. |
| [`docs/control-state.md`](docs/control-state.md) | How agent status survived the retirement of the workspace heartbeat file. |
| [`docs/decision-model.md`](docs/decision-model.md) | Cheap non-autoregressive decision scoring, and the hardened gate that keeps safety deterministic. |

Architecture decisions: [`docs/adr/`](docs/adr/).

---

## Repository layout

```
openclaw-ai-team/
├── README.md                     # this file
├── CHANGELOG.md                  # release history
├── docs/                         # architecture and reasoning
│   ├── adr/                      # architecture decision records
│   │   └── README.md
│   ├── architecture.md
│   ├── delegation-model.md
│   ├── concurrency.md
│   ├── control-state.md
│   ├── decision-model.md
│   ├── lessons-learned.md        # ★ the differentiator
│   └── diagrams/architecture.md  # mermaid source
├── config/
│   ├── openclaw.example.json     # sanitized config (placeholders only)
│   └── README.md                 # what each block does
├── agents/
│   ├── bob/     AGENTS.md SOUL.md IDENTITY.md TOOLS.md
│   ├── paul/    ... + skills/
│   ├── rita/    ... + skills/
│   └── michael/ ... + skills/
├── skills/
│   ├── shared/                   # canonical cross-agent protocols
│   └── legacy/                   # superseded skills, kept for history
├── scripts/
│   ├── decision-decide.mjs       # decision-model client
│   ├── decision-gate.mjs         # hardened safety gate
│   ├── sanitize-config.mjs       # strips credentials from config
│   └── check-links.py            # Markdown link checker (CI)
├── tests/                        # node:test suites for the scripts
├── .github/workflows/
│   └── ci.yml                    # tests + link check on push/PR
├── ops/
│   ├── GPU_BOARD.md              # concurrency lock (single GPU)
│   ├── STATUS_BOARD.md           # cross-agent status
│   └── ACCOUNTABILITY.md         # stall and escalation rules
└── examples/                     # redacted sample outputs
    └── decision-gate-demo.mjs    # no-model gate demo (node examples/decision-gate-demo.mjs)
```

---

## What this demonstrates

- **Role separation** — an orchestrator that delegates instead of doing, with explicit domain
  boundaries per agent.
- **Bounded delegation** — decomposition rules, task-size caps, and a hard serialization
  constraint on a single GPU.
- **Deterministic safety** — mandatory policy failures block in code before any model is
  consulted; a model failure is never treated as approval.
- **Verification-first reporting** — deliverables are checked against claimed evidence;
  "HTTP 200" is explicitly documented as insufficient.
- **Graceful degradation** — documented fallback lanes rather than silent failure.
- **Operational honesty** — a lessons-learned file that records mistakes rather than hiding them.

---

## Quickstart

Requirements: Docker Desktop, [OpenClaw](https://docs.openclaw.ai), and **a model provider** —
local or hosted.

Ollama appears throughout this repo as the **example** provider because it runs locally and
costs nothing, which suited this deployment. It is not a requirement. OpenClaw supports 60+
providers — Anthropic, OpenAI, Google, Groq, OpenRouter, Bedrock, vLLM, and on — and any of them
can serve these agents. The only thing that changes is the `models.providers` block in your
config. See [docs.openclaw.ai/providers](https://docs.openclaw.ai/providers).

```bash
# 1. Clone
git clone <this-repo> openclaw-ai-team && cd openclaw-ai-team

# 2. Install your own config — never edit the example in place
cp config/openclaw.example.json ~/.openclaw/openclaw.json
cp .env.example ~/.openclaw/.env

# 3. Fill in your own credentials
#    - models.providers.*.apiKey   -> your provider keys
#    - channels.*.token            -> your bot tokens (if you enable a channel)

# 4. Pull the models you chose, then set their exact IDs in your config
ollama pull <your-model>              # repeat per model you assigned
ollama ls                             # confirm the IDs match your config exactly

# 5. Start the gateway and verify
openclaw gateway run --bind loopback --port 18789
curl -s http://127.0.0.1:18789/health        # -> {"ok":true,"status":"live"}
```

Then copy the agent instruction files into place:

```bash
for a in bob:workspace paul:workspace-paul rita:workspace-rita michael:workspace-michael; do
  agent="${a%%:*}"; dir="${a##*:}"
  cp agents/$agent/*.md ~/.openclaw/$dir/
done
```

Detailed setup, model wiring, and channel configuration: [`config/README.md`](config/README.md).

**New to this?** The quickstart above is the short version. [`INSTALL.md`](INSTALL.md) is the
full walkthrough — dependency checks, model-ID pitfalls, the agent/skill copy steps people skip,
and a troubleshooting table for the failures that actually happen.

---

## Security and privacy

This repository contains **no credentials**. The config is sanitized by
`scripts/sanitize-config.mjs`, which refuses to emit any value it still considers a live
credential.

Deliberately excluded: session transcripts, daily memory logs, private reflection files,
approval queues, business research, and the application source tree.

Never commit a real `openclaw.json`. Regenerate the example with:

```bash
node scripts/sanitize-config.mjs ~/.openclaw/openclaw.json > config/openclaw.example.json
```

---

## License

See [`LICENSE`](LICENSE) — MIT. Release history: [`CHANGELOG.md`](CHANGELOG.md).

**Companion repo:** this repo is the operating model; the dashboard implementation is
<https://github.com/brian-ebarb/openclaw-dashboard>.

### Third-party material

Skills under `agents/*/skills/` and `skills/legacy/` are bundled for reference and were written by
other authors (installed from ClawHub and the wider skill ecosystem). They retain their original
licenses; the MIT license above covers the files authored for this repository (`scripts/`,
`docs/`, `agents/*/*.md`, `config/`, `ops/`, `examples/`).

Questions about the third-party skills should go to their original authors.

## Support

Everything here is MIT-licensed and free to adapt. If the architecture notes or failure write-ups saved you some trial and error, you can leave a tip:

- **BTC:** `bc1q305mym0v0dc0fhxlhlrsxd75m6ux9a9czv2we5`
