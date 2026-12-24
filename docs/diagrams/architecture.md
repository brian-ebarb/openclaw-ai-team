# Architecture Diagram (source)

Rendered version appears in the README. This file is the editable source.

```mermaid
flowchart TB
    Owner["OWNER / CEO<br/>approves anything public"]

    subgraph ORCH["Orchestration"]
        COO["COO — Orchestrator<br/>decides WHAT and WHO<br/>never implements"]
    end

    subgraph DEPT["Department Heads"]
        CTO["CTO — Engineering"]
        CDO["CDO — Research"]
        CMO["CMO — Marketing"]
    end

    subgraph EXEC["Execution"]
        Worker["Local worker<br/>your-local-worker-model<br/>ONE AT A TIME"]
        Board["GPU board lock<br/>serializes spawns"]
    end

    subgraph DEC["Decision Layer"]
        Gate["Hardened gate<br/>deterministic rules first"]
        DM["Decision model<br/>1 pass, 0 output tokens"]
    end

    Owner -->|approval gate| COO
    COO -->|bounded brief| CTO
    COO -->|bounded brief| CDO
    COO -->|bounded brief| CMO

    CTO -->|micro-task| Board
    CDO -->|micro-task| Board
    CMO -->|micro-task| Board
    Board --> Worker

    Worker -->|deliverable| CTO
    Worker -->|deliverable| CDO
    Worker -->|deliverable| CMO

    CTO -->|claim + evidence| COO
    CDO -->|claim + evidence| COO
    CMO -->|claim + evidence| COO

    COO -->|safety-critical question| Gate
    Gate -->|only if no mandatory failure| DM
    Gate -->|mandatory failure| COO
```

## The control loop, in one line

> Brief → bounded work → claimed evidence → **verification** → accept or reject.

Everything in this diagram exists to make that loop's last step real rather than ceremonial.

## Key structural properties

1. **The owner is outside the loop** except at the approval gate. The team produces; the owner
   authorizes. It does not ask the owner to make operating decisions.
2. **The orchestrator never produces.** It reviews. That asymmetry is what makes review honest.
3. **Departments never talk to each other directly.** Work routes through the orchestrator, so
   cross-department sequencing stays visible and gated.
4. **The GPU board sits between every department and the worker.** One spawn system-wide, by
   construction rather than by discipline.
5. **The gate precedes the decision model.** A mandatory policy failure returns before any model is
   consulted, so the probabilistic layer cannot override policy.
