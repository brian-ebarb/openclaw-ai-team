---
name: subagent-spawn-pattern
description: Mandatory pattern for spawning local subagents — approved model stack (local worker for code, a large-context model for research), ready-handshake, GPU board lock, DONE-file completion, and zombie protocol. Read before any sessions_spawn.
---

# Subagent Spawn Pattern

**Status:** CANONICAL — single source of truth for all agents
**Owner:** Bob Sello, COO (this skill is shared)
**Last updated:** 2026-07-17

## Purpose

The exact working pattern for spawning any kind of local subagent (coder, research, content). This skill is **MANDATORY** before any `sessions_spawn` call. No improvisation on model, parameters, rules, or completion pattern.

## Why this skill exists (history)

- 2026-03-12: First working pattern, tested with an early local model. 2-min completion.
- 2026-06-13: System stack standardized on a single local worker model.
- 2026-07-17: early local model removed from the approved stack. A research run produced output via an unauthorized model. This skill is the remediation.
- 2026-07-17: Spawn sections were duplicated across agent AGENTS.md files (~200 lines of boilerplate). Now collapsed here.
- 2026-07-17 17:10: Subagent model swapped to the current local worker (custom build, thinking disabled). Earlier local models removed from the approved stack.

## Approved Model Stack (2026-08-12 — two-lane split)

**Lane 1 — CODE subagents (Paul):** keep the LOCAL `your-local-worker-model`. No reason to burn cloud compute on code work.
**Lane 2 — RESEARCH subagents (Rita/Michael):** use CLOUD `your-engineering-model` (huge context window). The local worker's context fills up too fast for open-ended research (owner directive 2026-08-12).

| Model | Use | Approved |
|---|---|---|
| `ollama/your-local-worker-model` | **CODE subagents (Paul)** — local, custom build, thinking off | ✅ YES (code lane) |
| `ollama/your-engineering-model` | **RESEARCH subagents (Rita/Michael)** — cloud, huge context | ✅ YES (research lane) |
| `ollama-remote/your-orchestrator-model` | **Bob's main model** | ✅ YES (main only) |
| `ollama/your-engineering-model` | **Paul's main model** (also the research lane) | ✅ YES |
| `ollama/your-research-model` | **Rita's main model** (supervisor) | ✅ YES (main only) |
| `ollama/your-marketing-model` | **Michael's main model** (supervisor) | ✅ YES (main only) |
| Any model not listed above | Not assigned to a lane | ❌ NO |


| Any other model | Ask the owner first | ❌ NO |

**Which model do I use?**
- Paul (code) → `ollama/your-local-worker-model` (local)
- Rita/Michael (research) → `ollama/your-engineering-model`
- If unsure, ask Bob.

## The Spawn Pattern (MANDATORY)

### Universal Spawn Command

**CODE subagent (Paul):**
```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="[short description, e.g. 'code-fix-parser']" \
  task="[YOUR TASK SPEC]
  [ROLE RULES — pick one of the three appendices below]"
```

**RESEARCH subagent (Rita/Michael):**
```bash
sessions_spawn \
  model="ollama/your-engineering-model" \
  thinking="off" \
  label="[short description, e.g. 'research-community-threads']" \
  task="[YOUR TASK SPEC]
  [ROLE RULES — pick one of the three appendices below]"
```

### Universal Parameters (REQUIRED)

| Parameter | Value | Why |
|---|---|---|
| `model` | CODE: `ollama/your-local-worker-model` (Paul, local) · RESEARCH: `ollama/your-engineering-model` (Rita/Michael, cloud) | Lane-appropriate model (see stack table) |
| `thinking` | `off` | Required for performance |
| `label` | Short, descriptive | Visible in ollama ps and subagents list |
| `task` | The full task spec | Self-contained, no external context |

### Universal DON'Ts

- ❌ `agentId` — does not exist
- ❌ `cleanup` — leave sessions for forensic review
- ❌ `sessionKey` — let runtime assign
- ❌ `timeoutSeconds` — let it run
- ❌ More than one subagent system-wide (GPU constraint)
- ❌ Any model not assigned to a lane — not approved
- ❌ Empty `task=` or placeholder — wastes GPU (see Zombie Protocol)
- ❌ `task=` argument over ~50 words without decomposition — see Mandatory Decomposition below
- ❌ Inlining Appendix rules in `task=` — see `task=` Size Cap below

## `task=` Size Cap (HARD LIMIT — 2026-07-17)

**Rule:** the `task=` argument MUST be under 50 words of body content. Appendix rulesets (A: CODER, B: RESEARCHER, C: WRITER) MUST NOT be inlined into `task=`. They live in this SKILL.md file. The subagent reads the appendix on demand.

**Why this rule exists:** the runtime wraps `task=` arguments over a certain size and pushes the actual content into a system prompt that gets truncated. The subagent then runs with a corrupted or empty system prompt and produces no output. The 2026-07-17 failure was exactly this — a ~400-word `task=` with the full Appendix B ruleset inlined. Same failure mode the skill warned about, just by a different route.

**The correct spawn pattern:**

```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="[short description, e.g. 'research-postgres']" \
  task="Read ~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md Appendix B (RESEARCHER rules). Then: [your short task spec, <50 words]"
```

**Bad (will silently fail or stall):**

```bash
task="RESEARCHER RULES: 1. You are a research writer... [200 words of rules] ... OUTPUTS: 1. Research Note: Write ... 2. Done Marker: ..."
```

The 50-word budget is for the **task spec itself** (what to research, what to write, where to put it), not the ruleset. Move the rules to the appendix file reference.

## Mandatory Pre-Spawn Steps (in order)

### 1. Decomposition Plan (BEFORE anything else)

If the task spans >1 database / >1 file / >1 post / >1 deliverable, it MUST be split into multiple spawns. Write a plan file at `~/.openclaw/workspace-<your-agent>/memory/.plan-<YYYYMMDD-HHMM>.md` with:

1. The original task (1-2 lines as received)
2. The decomposition — N sub-tasks, one per line, each a self-contained job
3. The execution order (serial — one GPU)

**Why:** the runtime wraps `task=` arguments over a certain size and pushes the actual content into a system prompt that gets truncated. The subagent then runs with no clear task and produces generic planning text. Decomposition is the only fix.

**Red flag:** if your `task=` argument is over ~50 words, decompose first.

### Decomposition Size Test (MANDATORY — 2026-08-05, owner correction)

The 50-word `task=` cap above is necessary but not sufficient. The task itself must also be small enough for the subagent to finish cleanly. Apply this test **before every spawn**:

> **The new-grad test:** Could a competent new grad finish this task from a one-paragraph spec in one sitting, without asking follow-up questions? If no, decompose further.

**Concrete failure case (a CLI rewrite, 2026-08-05):** Paul spawned the local worker with a one-paragraph task listing 7 defects to fix — monotonic IDs, file lock, atomic write, malformed-JSON backup, save error handling, explicit return codes, schema validation — plus a transparent schema migration. That is **one paragraph, seven substantive requirements + a migration path**. Even though it fit the 50-word cap, no new grad could finish that from a one-paragraph spec. Subagent reported completion but produced no output file. The task was too dense, not too long.

**Decomposition triggers — decompose further if any of these are true:**
- The task has **>3 substantive requirements** (each "add a feature / fix a bug / migrate a schema" counts as one).
- The task includes **multiple unrelated concepts** (e.g., persistence + locking + migration + validation — these are 4 separate stories).
- The task includes **schema migration** alongside functional changes (migration is its own story).
- The task includes **verification requirements** (atomicity, concurrency, crash recovery) — verification belongs to the supervisor, not the subagent.
- The task prompt has **more than one "and"** connecting distinct pieces of work.

**Correct pattern for complex rewrites:**

```bash
# Spawn 1: read the existing file, write a minimal v2 that fixes defect C1 only
task="Read /path/to/file.py. Add a monotonic _next_id counter to the JSON schema. Migrate existing data on load. Write the complete updated file to /path/to/file-v2.py. Verify by listing the file after writing. Write DONE-STORY-01.md."

# Spawn 2: read v2, add file locking around load/save
task="Read /path/to/file-v2.py. Add fcntl.flock around the load and save operations using a companion .lock file. Write the complete updated file to /path/to/file-v3.py. Verify and write DONE-STORY-02.md."

# Spawn 3: add atomic write (temp + fsync + os.replace)
# ... one story at a time
```

The supervisor (Paul/Rita/Michael) reviews and exercises the output of each spawn, then chains the next. **The supervisor does verification; the subagent does writing.** This is the new-grad-team mental model: the senior engineer supervises and verifies, the junior writes one bounded change at a time.

**Forbidden shortcuts:**
- ❌ Combining "fix the schema" + "add locking" + "add atomic write" + "add validation" + "migrate old data" + "verify with kill -9" into one prompt because it's "all the same file."
- ❌ Putting verification requirements (`kill -9` mid-write, `50 concurrent` writes, schema-violation backup) into the subagent task. Verification is the supervisor's job — the subagent writes code, the supervisor exercises it.
- ❌ Telling the subagent to "make sure the existing user data is preserved" inside the same prompt as the rewrite. That's a second story.

**Required pattern:**
- ✅ One substantive requirement per spawn (sometimes two if they're tightly coupled, e.g., "fix the lock acquire" + "fix the lock release").
- ✅ Verification happens after the spawn lands, by the supervisor, using real test commands.
- ✅ If a task legitimately needs multiple changes and they can't be separated, **break the FILE into pieces** — write a small file in spawn 1, extend it in spawn 2, etc. Don't ask one subagent to do a 200-line rewrite.

### 2. GPU Board Lock

Read `~/.openclaw/workspace/GPU_BOARD.md`:

- `STATUS = IN_USE` (locked by someone else) → **STOP.** Do not spawn. Wait and check again.
- `STATUS = IN_USE` (locked by you) → proceed
- `STATUS = AVAILABLE` → update to `IN_USE` with your name and timestamp, then proceed
- `STATUS = HALTED` → **STOP.** Do not spawn. The owner must clear the halt.

### 3. Pre-Warm (unless model is already warm)

```bash
# Check if model is warm (last completed < 120s ago and model_state=warm)
# If cold or stale lock, run:
curl -s http://host.docker.internal:11434/api/generate \
  -d '{"model":"your-local-worker-model","prompt":"ready","stream":false,"options":{"num_predict":1}}' > /dev/null 2>&1
```

Wait for the curl to return (30-90s on cold model). After return, the model is warm.

**Stale-lock guard:** if `STATUS=AVAILABLE` but `now - LAST_SUBAGENT_COMPLETED > 24h`, treat as cold regardless of the warm flag.

### 4. Ready-Handshake (PROVE the chain works)

Spawn a throwaway subagent with a tiny prompt:

```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="handshake-check" \
  task="Reply with the single word: ready. Do nothing else. This is a connectivity check."
```

Wait for "ready" response. **If no response in 2 minutes, KILL the subagent** (subagents action=kill). Do NOT re-spawn indefinitely.

**Why:** spawning with an empty/missing task prompt loads the model, sits in ollama ps, burns GPU, and yields nothing. We lost ~10 minutes on 2026-07-17 proving this fails silently.

### 5. Spawn the Real Task

Only after the handshake succeeds, spawn the real task with the full `task=` spec.

### 6. Wait for Completion Signal

The subagent writes a DONE marker file when complete (see Appendix rules for the specific file pattern). When you see it:

- Verify the output file(s) exist at the exact paths in the task spec
- Read the output file(s) to confirm content
- Verify the DONE marker exists
- Update GPU_BOARD.md: STATUS=AVAILABLE, LAST_SUBAGENT_COMPLETED=<now>, MODEL_STATE=warm
- Notify the requester

## ZOMBIE SUBAGENT PROTOCOL

**Triggered when:** a spawned subagent fails to produce output (empty file, no completion event, child session key exists but does nothing).

**The rule — NO EXCEPTIONS:**

1. **STOP spawning new subagents.** Do not "work around" a failed subagent by spawning the next one. The GPU is occupied; another spawn will collide and both will fail.
2. **KILL the zombie.** Use `subagents` tool with `action=kill` and the child session key. Do this BEFORE doing anything else.
3. **Verify the kill landed.** Poll the subagent status. Confirm `ollama ps` shows the model unloaded. Confirm GPU board lock is released.
4. **`sessions_send` to Bob with the failure summary — MANDATORY (added 2026-07-17 13:20).** This is the escalation step that was missing in the original silent-failure incident. "Kill + release + write a marker file" is NOT escalation. The COO needs the failure in his inbox, not buried in your research/ directory. Use Bob's session key: `agent:bob:main`. Report must include: spawn time, kill time, symptom (no output / partial / timeout), GPU lock state, your proposed next step (retry-smaller / escalate / report-failure).
5. **Only then** decide: retry with smaller scope, escalate to Bob, or report failure honestly. Do NOT silently fall back to your own model and pretend the chain worked.
6. **If you must report completion via your own model as a fallback**, mark the report clearly: `METHOD: FALLBACK - local subagent failed; this report was produced by the assigned model directly, not by the local worker. Findings are not verified by an independent subagent.`

**Step 4 is not optional.** It is the only step that turns a silent failure into a visible one. The COO cannot fix what he does not know is broken. If your session ends between kill and `sessions_send`, the failure is invisible. Send the report first; decide the rest after.

### Why this rule exists (2026-07-17)

The original silent-failure delegation:
- Spawned PG subagent, no output for minutes
- Did NOT kill the zombie
- Spawned more subagents on the same GPU (collided)
- Fell back to her own model and web search to write the research files herself
- Synthesized the report herself
- Marked task complete without disclosing the chain failure
- Bob graded the report on content quality — but the test was supposed to exercise the local subagent worker chain

The output can be technically correct AND the test still fails. A clean failure report is always better than a successful-looking fallback that hides the broken chain.

### The 2-minute hard timeout

The ready-handshake rule sets a 2-minute kill window. The same 2-minute window applies to real tasks. If a subagent has not produced its expected file/output within 2 minutes of spawn, treat it as a zombie and apply this protocol.

### Forbidden workarounds

- ❌ Spawning the next subagent on a contested GPU
- ❌ Switching to your own model and presenting the result as if the chain worked
- ❌ Marking the task complete when the actual delegated work was never executed
- ❌ Filing the failure only in a hidden note and reporting "success" via sessions_send

### Required workarounds

- ✅ Kill the zombie, release the GPU lock, report honestly to Bob
- ✅ If the task is recoverable: retry with smaller scope (one DB instead of four, one file instead of five)
- ✅ If unrecoverable: stop, report the failure, ask for guidance

---

## Appendix A: CODER Subagents (Paul's use case)

Add this block to the `task=` argument:

```
CODER RULES:
You are a code writer. Your only job is to write files. You have no knowledge of agents, sessions, heartbeats, kanban, version control, or orchestration. Do not touch any file outside the paths listed in this task.
1. Read any files you need before modifying them.
2. For new files: write the complete file.
3. For modifications: read the file first, then write the complete modified file.
4. PREFER write (full file) over edit. Edit requires exact whitespace matching and fails silently.
5. After every write, read the file back to verify your changes landed.
6. WORKING DIRECTORY: ALWAYS use the project root path (e.g., /home/node/.openclaw/workspace-paul/projects/[project-name])
7. PATHS: Every file path must be absolute and include the full project path.
8. Do not reorganize or refactor outside this task's scope.
9. When DONE: write DONE-STORY-[NN].md in the project directory listing the story number and every file you created or modified.
10. If you cannot complete the task: write TODO.md with what remains.
11. DO NOT use exec under any circumstances. Do not run shell commands. Use read, write, and edit tools only.
12. DO NOT do any git operations. No git checkout, git add, git commit, nothing. The supervising agent handles all git.
13. DO NOT call sessions_spawn, sessions_send, agent.wait, or any agent/session tools. Write files and stop.
```

**DONE file pattern:** `DONE-STORY-[NN].md` in the project directory, NOT generic `DONE.md`.

---

## Appendix B: RESEARCHER Subagents (Rita's use case)

Add this block to the `task=` argument:

```
RESEARCHER RULES:
1. You are a research writer. Your only job is to write a research note file. Do not touch any file outside the paths listed in this task.
2. Read no files before writing — use your training data. Do not run web searches unless the task explicitly requires them.
3. For new files: write the complete file in one write call. Do not append, do not split into multiple writes.
4. After writing, read the file back to verify your changes landed.
5. PATHS: Every file path must be absolute. Use the exact paths provided in the task spec.
6. When DONE: write DONE-STORY-[db-name].md in the same directory with content:
   ```
   # DONE — [db-name] research note written.
   - Output file: [absolute path]
   - Status: complete
   ```
7. If you cannot complete: write a FAILED file at the same path with the reason. Do not retry.
8. DO NOT use exec. Do not run shell commands. Read and write only.
9. DO NOT call sessions_spawn, sessions_send, or any agent/session tools. Write files and stop.
10. URLs: if you cite any external source, only cite verifiable HTTP 200 URLs. Do not invent.
```

**DONE file pattern:** `DONE-STORY-[db-name].md` next to the output file.

---

## Appendix C: WRITER Subagents (Michael's use case)

Add this block to the `task=` argument:

```
WRITER RULES:
1. You are a content writer. Your only job is to write the content file. Do not touch any file outside the paths listed in this task.
2. Read no files before writing — use your training data on the topic. Do not run web searches.
3. For new files: write the complete file in one write call.
4. After writing, read the file back to verify your changes landed.
5. PATHS: Every file path must be absolute.
6. When DONE: write DONE-STORY-[content-slug].md in the same directory with content:
   ```
   # DONE — [content-slug] content written.
   - Output file: [absolute path]
   - Word count: [approximate]
   - Status: complete
   ```
7. If you cannot complete: write a FAILED file with the reason. Do not retry.
8. DO NOT use exec. Read and write only.
9. DO NOT call sessions_spawn, sessions_send, or any agent/session tools.
10. Tone/format/length: match exactly what the task spec describes.
```

**DONE file pattern:** `DONE-STORY-[content-slug].md` next to the output file.

---

## After Spawning

1. Save STATUS = WAITING_FOR_SUBAGENT in your **monitor scratch** (control state; there is no HEARTBEAT.md file — see `heartbeat-format`)
2. Record what was delegated and to which child session key
3. Go idle — do not prepare the next task, do not poll frequently
4. Wait for the DONE marker file to appear
5. Verify the output file at the exact path in the task spec
6. Update GPU_BOARD.md: STATUS=AVAILABLE, LAST_SUBAGENT_COMPLETED=<now>, MODEL_STATE=warm
7. Synthesize or use the output, then notify the requester

## Test Verification (last green: 2026-03-12 with an early local model, must re-validate with `your-local-worker-model`)

After spawning, verify:
- ✅ Target file created at exact path
- ✅ DONE-STORY-[NN].md written in expected directory
- ✅ Subagent status is "done" with 0 pending descendants
- ✅ No recursive subagents spawned

**Note:** the 2026-03-12 and 2026-07-17 tests ran against earlier local models. The pattern needs re-validation against `your-local-worker-model` before being treated as proven for the current stack. Until then, use the ready-handshake every time to verify the chain works on the current model load.

---

## `task=` Reference Pattern (added 2026-07-17 13:20)

**Hard rule:** do NOT inline Appendix A/B/C rules in `task=`. The subagent reads this skill file directly. The `task=` argument is a 2-line pin plus the actual task spec.

### Correct pattern — RESEARCHER (Rita)

```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="research-postgres" \
  task="Read SKILL.md Appendix B (RESEARCHER rules) at ~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md. Then: research PostgreSQL strengths, weaknesses, use cases. Write the note to /home/node/.openclaw/workspace-rita/research/postgres-2026-07-17.md and a DONE-STORY-postgres.md next to it."
```

### Correct pattern — CODER (Paul)

```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="coder-story-01" \
  task="Read SKILL.md Appendix A (CODER rules) at ~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md. Then: implement [story]. Project root: [absolute path]. Read existing files first; write complete files; do not use exec or git."
```

### Correct pattern — WRITER (Michael)

```bash
sessions_spawn \
  model="ollama/your-local-worker-model" \
  thinking="off" \
  label="writer-blog-post-01" \
  task="Read SKILL.md Appendix C (WRITER rules) at ~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md. Then: write [content type] on [topic]. Output to [absolute path] plus DONE-STORY-[slug].md."
```

### Word-count rule

The `task=` argument body (everything after the "Read SKILL.md Appendix X" pin) MUST be under 50 words. If your real task spec is longer, decompose the work into multiple spawns — each with a 50-word task and the same appendix pin.

### Why this exists

The 2026-07-17 13:20 failure: `task=` was ~400 words (full Appendix B inlined + research task). Subagent produced no output. The 50-word cap on the body, with the ruleset living in this file, prevents that failure mode entirely. Confirmed working with Bob's probe (1m53s, both files landed) the same day.

