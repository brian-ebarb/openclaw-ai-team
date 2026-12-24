# Research-Subagent Browser Pattern (Paul's fix — 2026-09-14)

**Problem this solves:** Opportunity-research subagents (community-forum sweeps) timed out at
~13.5 min with "0 tokens" on 09-11 and 09-14. Root cause was NOT the model (your-orchestrator-model)
and NOT the CDP relay — both are proven fine from an isolated child (diagnostic probe: browser
tool listed all live tabs in 22 s; direct model call 0.8 s). Root cause was a decomposition
violation + shared tab pollution.

## The two real causes
1. **One mega spawn per task.** The failing brief handed ONE child a full multi-item, multi-source sweep plus a skill-doc read requirement. The child produced only tool-use turns
   (dozens of browser navigate/snapshot/grep cycles = 0 VISIBLE text tokens), hit the
   `runTimeoutSeconds=900` cap, and was killed before a text conclusion. 0 tokens ≠ stalled; it
   was grinding tool calls and ran out of time.
2. **Shared tab pollution.** The CDP relay (YOUR-BROWSER-RELAY-HOST:9222 — direct host Chrome IP) accumulates every
   research tab across runs and is never cleaned. Observed: dozens of targets and pages — stale
   search tabs, group pages, workers, reCAPTCHA iframes, and unrelated tabs. Every browser tool
   call drags this list into context, slowing navigation and polluting a shared authenticated browser.

## The fix (delegation + hygiene — no code change, no live workflow touched)
- **One subagent per SOURCE.** each community = one spawn, each group/page = one spawn.
  Serial. Each child gets a bounded micro-task (≤ a handful of URLs) and its own
  output schema. Finishes well under 15 min.
- **Use the `browser` tool by targetId/tabId**, not raw exec+curl+Node-websocket CDP. The tool
  works from an isolated child with `profile="remote"` (attachOnly, CDP IP YOUR-BROWSER-RELAY-HOST:9222).
- **Clean stale tabs before each sweep.** The relay must start each run clean; drop accumulated
  research/worker/unrelated tabs first.

## Reproducible checklist for Michael's research runs
1. Before spawning, close stale tabs on the relay (list `/json/list`, close non-essential
   pages; close any unrelated tab immediately — hygiene + integrity).
2. Spawn one research subagent per source with a bounded task:
   - model=ollama/your-engineering-model, thinking=off
   - task = ONE source + ≤5 URLs to check + the exact output fields (URL, title, age,
     buyer-intent keywords, classification, verification proof). Keep task < ~50 words.
   - Do NOT include "read SKILL.md then do X" — paste the needed rules inline, small.
3. Wait for each child, verify its output file/DONE marker, then spawn the next source.
4. Synthesize findings into the batch report yourself (supervisor) after all source children land.

## Verification evidence (2026-09-14)
- Probe child (research model, thinking=off): browser action="tabs" profile="remote" -> SUCCESS,
   returned the tab list in 22 s. GPU released after.
- Direct chat to the orchestrator model and a multimodal modeld via host.docker.internal:11434:
   0.8 s / 3 s — model endpoints healthy.
- Plan file: memory/.plan-20260914-BROWSER-SUBAGENT.md
