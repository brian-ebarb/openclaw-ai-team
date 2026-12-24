---
name: research-source-access
description: Mandatory protocol for how research agents access bot-restricted web sources, AND which model does the research. Encodes two hard lessons from the owner: (1) USE THE BROWSER RELAY for bot-restricted sources — no excuses, no skipping; (2) research subagents run on a CLOUD large-context model, NOT the local worker, because its context window fills up too fast. Triggers on: "bot-restricted", "browser relay", "CDP proxy", "subagent for research", "research subagent", "why are you spawning subagents".
---

# Research Source Access — Browser Relay + Model Lane

**Effective:** 2026-08-12 07:47 CDT
**Source:** owner directive (paraphrased): stop treating bot-restricted sources as unavailable — use the browser relay for any bot-restricted web research. And: research subagents should run on a model with a large context window, not the narrow local worker.

This skill has TWO mandatory rules. Both are hard requirements, not suggestions.

---

## RULE 1 — USE THE BROWSER RELAY for bot-restricted sources

Community forums and any bot-restricted web source are **PRIMARY research sources, not optional.** The ~8.4KB anti-bot JS challenge stubs you hit on them are exactly what the browser relay solves. You have NO excuse to skip them.

### Pre-Flight Check (REQUIRED before declaring any source blocked)

**There is no CDP proxy to start or restart any more (removed 2026-10-18).** The `browser` tool's
`remote` profile now points straight at the host Chrome's CDP endpoint, so it just works. Do NOT run
`node ~/.openclaw/cdp-proxy.js` — that proxy is retired and the file is no longer needed.

Before claiming "the source is blocked", verify:

1. **Is the host browser reachable?** (one check)
   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' --max-time 3 http://YOUR-BROWSER-RELAY:9222/json/version
   ```
   - `200` = Chrome is up and reachable → **use the browser relay**. (This IP is the Docker gateway
     = what `host.docker.internal` resolves to. Chrome rejects the *hostname* in a Host header but
     accepts an **IP**, which is why we point at the IP directly.)
   - `000` = the host Chrome/relay is genuinely down → THEN declare FALLBACK and report the exact
     reason. Do NOT silently skip the source.
   - **Do NOT** `curl host.docker.internal:9222` without a Host header — it returns
     "Host header is specified and is not an IP address or localhost" (that is expected, not a fault).

2. **Is a target tab open in Chrome?**
   ```bash
   curl -s http://YOUR-BROWSER-RELAY:9222/json/list
   ```
   - Look for a tab with the source site in the URL.
   - Yes → reuse it. No → open one via the `browser` tool (see below) or:
     ```bash
     curl -X PUT "http://YOUR-BROWSER-RELAY:9222/json/new?https://example.com"
     ```
     (Must use PUT; GET returns 405.)

**If the endpoint is reachable and a target tab is open, the source is NOT blocked — use the browser relay. Do not declare FALLBACK.**

### Using the Browser Relay

**Path A — `browser` tool (preferred, and now the ONLY required path):** just call the tool with `profile="remote"` — it reads the CDP URL from config (`browser.profiles.remote.cdpUrl`), which points at the host IP. `browser(action="tabs", profile="remote")` to list tabs, `browser(action="open", profile="remote", url="...")` to open, `browser(action="navigate", profile="remote", targetId=t1, url="...")` to navigate, `browser(action="act", fn="...", kind="evaluate", profile="remote", targetId=t1)` to run JS in-page (e.g. fetch the site's JSON endpoint), `browser(action="snapshot", ...)` to extract rendered DOM. Pass `targetId` explicitly on every action (refs are ephemeral).

**Path B — direct CDP via curl + WebSocket (fallback if the `browser` tool is unavailable):** use the same IP endpoint `http://YOUR-BROWSER-RELAY:9222` (no Host header needed — it's an IP). See `~/.openclaw/workspace/skills/cdp-browser/SKILL.md`. Use `Runtime.evaluate` to read `document.body.innerText` for real page content.

### PROOF-OF-USE GATE (REQUIRED in every research report — added 2026-08-19, owner directive)

A report claiming "I used the browser relay" is NOT acceptable on its own. Every research deliverable MUST include a **`BROWSER RENDER LOG`** section that enumerates, per page actually rendered in the browser relay:

```
## BROWSER RENDER LOG
- rendered: https://community.example.com/feed/  (real feed, saw posts 1hr-10hr old)  [ok]
- rendered: https://forum.example.com/group/<id>/   (real posts mined)  [ok]
- attempted: https://community.example.com/topic/   (timeout x1, retried, ok)  [ok]
- NOT attempted: <any bot-restricted source skipped>
```

Rules:
1. Every row must state **rendered / attempted / NOT attempted**, the URL, and the outcome. A bare "METHOD: NORMAL" or a prose claim "I used the browser relay" does NOT satisfy this gate.
2. `attempted` rows must show the retry (timeouts are expected on bot-restricted sites — retry, do not give up).
3. `NOT attempted` on any bot-restricted PRIMARY source (community feeds, forum groups, social platforms) is an automatic report rejection. There is no acceptable reason to skip a primary source when the authenticated browser is up.
4. Any group/community that the authenticated browser is logged into is MANDATORY. "That source needs an authenticated session — give it to someone else" is NOT an acceptable outcome. You research it in the browser; you do not push it downstream.

**This is a verifiable gate, not a claim.** Bob will cross-check the render log against the CDP tab list (`curl -s http://YOUR-BROWSER-RELAY:9222/json/list`) and the session transcript. A report that cannot be substantiated by the actual tab list is rejected and returned.

### What to extract from the actual page
- **Real thread/post content** — read the actual body, not a search snippet.
- **Real dates** — freshness from the ACTUAL page date string, NOT search-engine snippet dates (a snippet saying "August 8" may be "August 8 2021").
- **Real buyer-intent language** — grep the page body for the keywords the finding will cite.
- **Group pages** — load the group/thread, read actual post content + reactions.

### URL verification standard (unchanged, still applies)
GET with browser User-Agent returns 200 + page body contains title/keywords matching the cited claim. A 403/202/406 on HEAD from the agent sandbox is bot-blocking, not a real failure — GET to confirm. Include the `verification` proof artifact array in every posted finding.

---

## RULE 2 — RESEARCH SUBAGENTS USE CLOUD `your-engineering-model`, NOT THE LOCAL WORKER

**The local subagent (`your-local-worker-model`) is a bounded micro-task worker, NOT a research agent.** Its context window is too narrow for open-ended multi-source research — it fills up too fast, produces planning text instead of output files, and times out. This is a confirmed, repeated failure (earlier research runs where subagents returned ~60 tokens of planning text and no output).

**The fix (owner directive 2026-08-12):** research subagents now run on a CLOUD `your-engineering-model` model, which has a large context window. This removes the context-window constraint that made local research subagents pointless.

### Model lane table (canonical)

| Task type | Owner | Subagent model |
|---|---|---|
| Multi-source research / synthesis | Supervisor (Rita/Michael) coordinates + synthesizes; subagent does the grunt research | `ollama/your-engineering-model` |
| Bounded single-page extraction | Supervisor → subagent | `your-engineering-model` (or local worker) |
| Structured data pull from a known file/URL | Supervisor → subagent | `your-engineering-model` (or local worker) |
| Formatting / transformation (read X, write Y) | Supervisor → subagent | `your-engineering-model` (or local worker) |
| **CODE work (Paul)** | Paul → subagent | `ollama/your-local-worker-model` (LOCAL — keep it) |

### What this means for Rita/Michael
- **You MAY spawn a research subagent** for open-ended multi-source research — but it MUST use `ollama/your-engineering-model`, NOT the local worker.
- **You are still the coordinator:** you decompose the research, dispatch the subagent(s), and do the final synthesis + quality judgment. The subagent does the grunt work.
- **Paul's code subagents stay on the local worker** — no reason to burn cloud compute on code work.
- An earlier rule that said "subagent MUST be spawned for research" is **SUPERSEDED** by this rule for the model choice. Bounded micro-tasks still use the local worker where appropriate.

### METHOD marker
- `METHOD: NORMAL` = the research chain worked as designed: supervisor decomposed + coordinated, and a research subagent (`ollama/your-engineering-model`) did the grunt multi-source research, with browser relay used for bot-restricted sources. This is the EXPECTED mode for multi-source research.
- `METHOD: FALLBACK` = browser relay was down and couldn't be restarted, OR the research subagent failed and you fell back to supervisor-direct. Fallback is the EXCEPTION, not the default.
- `METHOD: SUBAGENT-NOT-APPLICABLE` = subagent genuinely not appropriate (e.g., a tiny bounded single-URL lookup with no multi-source sweep — use judgment; when in doubt, spawn).
- Silent direct execution without a marker = auto-rejected by Bob.

**HARD RULE (owner directive 2026-08-13):** For multi-source research, the SUPERVISOR coordinates + synthesizes; the CHEAPER model (research subagent `your-engineering-model`) does the grunt research. Do NOT run multi-source sweeps directly on the supervisor as the default. If you intend to do supervisor-direct research, you must justify why a subagent isn't warranted and flag it. When in doubt, spawn the research subagent.

---

## Enforcement
- Violation 1: Bob rejects, sends back with this rule restated + PROOF-OF-USE GATE.
- Violation 2: Bob rejects, escalates to the owner.
- Violation 3: the owner stands the agent down for re-training.
- **2026-08-19 incident:** Rita returned a Phase 1 report claiming browser use with only 1 page actually rendered; an available authenticated source was never opened. This is the exact failure this gate prevents. Cross-check the render log against the live CDP tab list on every review.
