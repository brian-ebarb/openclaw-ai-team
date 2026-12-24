---
name: research-subagent-browser
description: Per-source research-subagent pattern for community forums and other bot-restricted sweeps — one bounded subagent per source, use the browser tool by targetId (profile="remote"), and clean stale CDP relay tabs before each run. Use when spawning opportunity-research subagents that drive the browser relay, or when a research subagent times out with "0 tokens".
---

# Research-Subagent Browser Pattern

Fixes the ~13.5-minute "0 tokens" timeout on opportunity-research subagents (community-forum
sweeps). Root cause was **not** the model or the CDP relay — it was a decomposition violation
plus shared-tab pollution.

## The two real causes
1. **One mega spawn per task** — a single child handed a full multi-item, multi-source sweep
   grinds dozens of browser tool calls (0 visible text tokens) and hits `runTimeoutSeconds`.
2. **Shared tab pollution** — the CDP relay accumulates every research tab and is never cleaned;
   every browser call drags the whole list into context.

## The fix (delegation + hygiene — no code change)
- **One subagent per SOURCE.** each community = one spawn, each page/group = one spawn.
  Serial. Each child gets a bounded micro-task (≤ a handful of URLs) and its own
  output schema. Finishes well under the cap.
- **Use the `browser` tool by targetId/tabId** (`profile="remote"`, attachOnly, CDP IP YOUR-BROWSER-RELAY-HOST:9222) —
  not raw exec + curl + Node websocket CDP.
- **Clean stale tabs before each sweep** — close prior-run search tabs, groups, reCAPTCHA
  iframes, workers, and any unrelated tab.

## Reproducible checklist
1. Close stale relay tabs (`/json/list`; close non-essential + any unrelated tab).
2. Spawn one subagent per source with a bounded task (< ~50 words; paste rules inline, do not
   make the child read a SKILL.md):
   - `model=ollama/your-engineering-model`, thinking=off
   - task = ONE source + ≤5 URLs + exact output fields (URL, title, age, buyer-intent keywords,
     classification, verification proof).
3. Wait for each child, verify its output file/DONE marker, then spawn the next source.
4. Synthesize the batch report yourself (supervisor) after all source children land.

## References
- `README.md` — full rationale + verification evidence (probe child, model health).
- `RUN-TEMPLATE.md` — the approved corrected run template (pre-run hygiene + spawn recipe).
