# Opportunity Research — Corrected Run Template (approved)

**Purpose:** Replace the old single-mega-spawn pattern (which timed out at the 15-min cap with
"0 tokens") with a decomposed, per-source sweep. Each source = one bounded
subagent spawn, spawned serially, each finishing well under the cap.

## Why this works (vs. the old pattern)
- Old: ONE subagent given a full multi-item, multi-source sweep + "read SKILL.md" → child
  grinds dozens of browser tool calls (0 visible text tokens), hits runTimeoutSeconds=900, dies.
- New: ONE subagent per source with a bounded micro-task → finishes fast, verifiable, cheap.

## MANDATORY pre-run hygiene (do this FIRST, before any spawn)
1. List relay targets: `browser` action="tabs" profile="remote" (or
   `curl -s http://YOUR-BROWSER-RELAY:9222/json/list`).
2. Close ALL stale pages: prior-run search tabs, group pages, reCAPTCHA iframe anchors, stray
   workers, and ANY unrelated tab. Keep only what the current run needs.
   - Close via `browser` action="close" targetId=<id>, or the CDP close endpoint.
3. Confirm the relay starts clean before spawning source #1.

## Corrected spawn recipe (repeat per source)
**One source per spawn. Serial. Verify each before the next.**

```
sessions_spawn
  model="ollama/your-engineering-model"
  thinking="off"
  label="research-SOURCE-<date>"
  task="<ONE source + ≤5 URLs + exact output fields. Inline the rules. Keep < ~50 words.>"
```

### The bounded task template (fill per source)
```
Using the `browser` tool (profile="remote"), check these URLs in source <X>
[list ≤5 URLs]. For each: report (URL, post title, age, upvotes/comments,
buyer-intent keywords found with 2+ grep hits, classification opportunity|watchlist|monitoring).
3-day freshness gate. Verify each URL by GET returning 200 AND body containing ≥2
buyer-intent keywords. Post nothing. Return results as a list only.
```

### Do NOT
- Do NOT combine multiple sources in one spawn.
- Do NOT include "read SKILL.md Appendix B then do X" — paste the needed rules inline, small.
- Do NOT ask the child to post findings (supervisor posts).
- Do NOT use raw exec+curl+Node-websocket CDP — use the `browser` tool by targetId/tabId.

## Source list (replace with your own sources)
Spawn ONE child per line, in order, verifying each before the next:
1. Community A — topic keywords
2. Community B — topic keywords
3. Community C — topic keywords
4. Community D — topic keywords
5. Community E — general buyer intent
6. Group F — topic keywords
7. Group G — topic keywords
(Other platforms only if authenticated; else web_search fallback, note NOT-rendered.)

## After all source children land
- Verify each child's output file / DONE-STORY-NN.md marker (verify, don't trust).
- Supervisor synthesizes findings into the batch report.
- POST each finding individually (finding-YYYYMMDD-NNN) with the verification array. Browser render
  log required, enumerating every page rendered / attempted / NOT-attempted with outcome.

## Verification evidence for this template
- Diagnostic probe: browser tool action="tabs" from an isolated child session
  returned the tab list in 22 s — the browser tool works from a child; the old failures were
  decomposition + pollution, not tool/model.
- Full pattern doc: ~/.openclaw/workspace-paul/skills/research-subagent-browser/README.md
- Plan file: ~/.openclaw/workspace-paul/memory/.plan-20260914-BROWSER-SUBAGENT.md
