---
name: url-verification-brief
description: URL-sensitive delegation standard for research and briefing work — mandatory 3-step URL verification (GET + content check) and a proof artifact per finding. Use whenever delegating research or content work that cites URLs or files findings to a queue.
---

# URL Verification Brief (URL-Sensitive Work)

**Status:** CANONICAL — promote to top of every delegation involving URLs, research, or briefings
**Owner:** Bob Sello, COO
**Established:** 2026-08-07 (after a 2026-08-07 research run failed URL content verification)

## Purpose

Every finding filed to the queue must be backed by evidence that ACTUALLY supports the claim. HTTP 200 is necessary but not sufficient. This skill defines the verification standard and the proof artifact every finding must carry.

## When This Skill Applies

Use this skill whenever Bob delegates any of:
- Daily market intelligence briefing (research agent)
- Recurring research briefings (marketing agent)
- Any URL-sensitive research or content work
- Any task that will result in a POST to the findings queue

## The 3-Step URL Verification Rule (REQUIRED, not optional)

Before any URL is cited as evidence in a finding, the agent must complete all three steps:

1. **GET the URL** with a browser User-Agent:
   ```bash
   curl -A "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36" -o /tmp/page.html "$url"
   ```

2. **Confirm 200 status code.** A 403/202/406 on HEAD from the agent sandbox is bot-blocking, not proof of failure — GET to confirm. A 200 on GET is the floor, not the ceiling.

3. **Grep the response body for at least 2 keywords from the buyer-intent claim.** Example: if the claim is about a broken part and a replacement need, the keywords checked on the cited URL must include at least 2 of the claim's terms. **Zero grep hits = the URL is NOT verified.**

If step 3 fails (0 keyword hits):
- Search for a replacement URL that does contain the buyer-intent keywords, OR
- Downgrade the finding from `opportunity` to `watchlist` with an explicit note: "URL cited does not contain buyer-intent language; finding downgraded pending direct thread inspection."

**Why this rule exists:** on 2026-07-24 Michael marked a URL "verified 200" based on HEAD-only when the actual page was 404. On 2026-08-07 he correctly reported "all 12 URLs verified HTTP 200" but the cited URLs did not contain the buyer-intent keywords he claimed — the findings were posted with evidence that didn't support the claim. Both incidents trace back to the same shortcut: skipping the content check.

## The Proof Artifact (REQUIRED on every new finding)

Every finding must include a `verification` array field in the posted JSON. One entry per URL in the `source` array. Format:

```json
{
  "id": "finding-20260807-001",
  "source": [
    "https://example.com/community/posts/abc123/",
    "https://example.com/community/posts/def456/"
  ],
  "verification": [
    {
      "url": "https://example.com/community/posts/abc123/",
      "method": "GET + grep",
      "statusCode": 200,
      "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
      "keywordsChecked": ["part name", "broken", "replacement", "fit"],
      "keywordsFound": ["part name", "broken"],
      "verifiedAt": "2026-08-07T14:32:00Z"
    },
    {
      "url": "https://example.com/community/posts/def456/",
      "method": "GET + grep",
      "statusCode": 200,
      "userAgent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
      "keywordsChecked": ["part name", "broken", "replacement", "fit"],
      "keywordsFound": ["part name", "replacement"],
      "verifiedAt": "2026-08-07T14:32:05Z"
    }
  ]
}
```

**Schema note:** `verification` is OPTIONAL in the relay schema today (backward-compat with existing 2026-07-24 and earlier findings). It is REQUIRED for all new findings from 2026-08-07 forward. Missing field on a new finding is an automatic incomplete-posting.

**Cross-check:** Bob (or the owner) can spot-check the artifact by re-running the grep on the claimed URL with the claimed keywords. If the timestamp is recent, the keywords match, and the GET still returns 200, the artifact is trustworthy.

## Brief Template Placement

When Bob delegates URL-sensitive work, the brief must include the verification rule at the TOP of the URL verification section — not buried in validation rules. Required sections in order:

1. **URL CONTENT VERIFICATION — REQUIRED, NOT OPTIONAL** (this skill, full text)
2. URL verification standard (with the 3 steps and the grep example)
3. Pre-POST schema validation checklist (must include `verification` array populated)
4. Unique-ID protocol (MEMORY 2026-08-06)
5. DELETE trap (MEMORY 2026-08-06)
6. Other validation rules

**Bob's pre-send check:** before every `sessions_send` involving URL-sensitive work, ask: "Does the brief include the 3-step verification rule + proof artifact requirement at the top of the URL section?" If no, add it before sending.

## Common Failure Modes (don't repeat)

- **HEAD-only verification:** agent checks 200 on HEAD, calls it verified. WRONG. GET only.
- **HTTP 200 only:** agent checks 200 on GET, calls it verified. WRONG. Must grep body.
- **Trust downstream URLs:** Research produced URLs from search engine indexing because a source's JSON API was 403'd. The downstream agent trusted them without re-verifying. Don't trust downstream data — verify at the leaf.
- **Skipping the proof artifact:** "URL verified" is unfalsifiable without the artifact. Always include the `verification` array.
- **Mirrors and proxies:** mirror sites, Google cache URLs, archive.org snapshots — these are NOT the canonical source. Resolve to the canonical source URL or mark as supplementary, not primary.

## Versioning

- **2026-08-07:** Initial rule established after a research run failed content verification.
- Pre-2026-08-07 findings (without `verification` field) are grandfathered — don't audit them retroactively unless the owner asks.
- **2026-08-07 (later same day):** Added the browser-relay fallback section. Provides logged-in access via the `browser` tool when a source's JSON API is 403-blocked. Pre-flight check added.
- **2026-10-18:** CDP proxy RETIRED. The `browser` tool's `remote` profile now points directly at the host Chrome CDP IP (`http://YOUR-BROWSER-RELAY:9222`). Do NOT start/restart `cdp-proxy.js`. All `localhost:9224` references below are superseded by `YOUR-BROWSER-RELAY-HOST:9222` (the Docker gateway IP that `host.docker.internal` resolves to; Chrome accepts an IP Host but rejects the hostname).

---

# Bot-Restricted Site Access — Browser Relay Fallback (added 2026-08-07)

**Problem:** A bot-restricted source's JSON API is systematically 403-blocked from the agent sandbox. Its HTML pages return 200 but render as JS-shell (no readable content). Without an alternative, the Phase 1 brief's primary-source rule is unsatisfiable and the run falls back to FALLBACK.

**Fix:** Drive searches through a Chrome browser relay, which is logged in with a residential IP and cookies. This bypasses both the IP-level block and the login redirect.

## Pre-Flight Check (REQUIRED before declaring a source blocked)

**No CDP proxy any more (retired 2026-10-18).** The `browser` tool's `remote` profile points at the host Chrome IP directly — there is nothing to start or restart. Verify:

1. **Is the host browser reachable?** `curl -s -o /dev/null -w '%{http_code}\n' --max-time 3 http://YOUR-BROWSER-RELAY:9222/json/version`
   - `200` = Chrome up, browser reachable → use the browser relay (below).
   - `000` = the host Chrome/relay is genuinely down → declare FALLBACK with the exact reason.

2. **Is a source tab open in Chrome?** `curl -s http://YOUR-BROWSER-RELAY:9222/json/list` and look for a tab with the source site in the URL.
   - Yes → reuse the existing tab.
   - No → open one via the `browser` tool (`action="open"`), or `curl -X PUT "http://YOUR-BROWSER-RELAY:9222/json/new?https://example.com"` (must use PUT, GET returns 405).

**If the endpoint is reachable and a source tab is open, the source is NOT blocked — use the browser relay. Do not declare FALLBACK.**

## Using the Browser Relay

The receiving agent has two paths to drive the browser. Prefer the `browser` tool; fall back to direct CDP if the tool is unavailable.

### Path A — `browser` tool (preferred)

The OpenClaw browser tool attaches to the running Chrome via the `remote` profile (CDP URL from config = the host IP). Use `browser(action="tabs", profile="remote")` to list tabs, `browser(action="open", profile="remote", url="...")` to open, `browser(action="navigate", profile="remote", targetId=t1, url="...")` to navigate, `browser(action="act", fn="...", kind="evaluate", profile="remote", targetId=t1)` to run JS in-page, `browser(action="snapshot", ...)` to extract page content as markdown.

Notes:
- The `remote` profile uses `attachOnly: true` — it cannot launch a browser, only attach to the host Chrome. If the host Chrome isn't running, that's an infrastructure failure (surface to Bob), not something the agent starts.
- Tab refs are ephemeral across calls; pass `targetId` (from `tabs` response) explicitly on every action.
- Bot-restricted sites load with reCAPTCHA iframes and JS-heavy content. `browser(action="snapshot")` extracts the rendered DOM as markdown, which is what we want for content verification.

### Path B — direct CDP via curl + WebSocket (fallback if `browser` tool is unavailable)

The `cdp-browser` skill at `~/.openclaw/workspace/skills/cdp-browser/SKILL.md` documents direct CDP usage. The Node.js `ws` module is at `/home/node/.openclaw/node_modules/ws/index.js`. WebSocket URLs are in `/json/list` response (`webSocketDebuggerUrl` field).

For content extraction, prefer:
```bash
curl -s "http://YOUR-BROWSER-RELAY:9222/json/list" | python3 -c "
import json, sys
tabs = json.load(sys.stdin)
for t in tabs:
    if '<your-source-domain>' in t.get('url', ''):
        print(t['id'], t['title'][:80], t['url'])
"
```

Then for each tab, fetch the page source via `Page.captureSnapshot` or `DOM.getOuterHTML` over WebSocket. Or use `Page.printToPDF` for a saved copy.

## What to Search

When driving a source via the browser relay, the agent should follow the brief's priority-source list. Use the site's native search and its New / Top / Hot sort tabs.

For each thread, extract:
- Title
- URL (canonical source URL, not the search results page)
- OP body (full text)
- Top 5 comments (with timestamps)
- Date posted
- Comment count
- Buyer-intent keywords

Then apply the same 3-step URL verification rule on each thread URL — GET the URL, confirm 200, grep for buyer-intent keywords. The browser-relay fetch does NOT bypass the verification rule; it's just a different transport to get the canonical URL into our hands.

## Verification Array Format (no change)

The `verification` array format is unchanged. The `method` field for browser-relay-fetched URLs should be `"GET via browser relay (CDP remote profile on YOUR-BROWSER-RELAY-HOST:9222)"` instead of `"GET + grep"` so the owner can spot-check the transport.

## Failure Modes

- **Host browser unreachable** → first check `curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://YOUR-BROWSER-RELAY:9222/json/version`. `000` means the host Chrome is down — this is an infrastructure failure (Chrome not running on the host), NOT something the agent fixes by starting a proxy (the proxy is retired). Surface to Bob with the diagnostic; HALT Phase 1 rather than FALLBACK silently.
- **Source tab blocked by reCAPTCHA** → the logged-in session should bypass this; if it doesn't, the reCAPTCHA challenge is shown on the page. The agent should NOT attempt to solve reCAPTCHA puzzles (would require human interaction or a paid service). Instead, switch to a different tab or wait for the challenge to clear.
- **Browser action timeouts** → the `browser` tool may time out on slow pages. Increase `timeoutMs` (default 15000) to 30000+ for heavy pages. If it still times out, fall back to direct CDP via Path B.
- **No Chrome browser running on the host** → the endpoint returns `000`. This is an infrastructure failure (the owner's Chrome not running). Surface to Bob and HALT Phase 1; do not FALLBACK silently.

## Bob's Pre-Send Check (updated 2026-08-07 11:27 CDT)

Before sending any Phase 1 brief that includes bot-restricted research, ask: "Does the brief include the browser-relay fallback clause + pre-flight check?" If no, add it before sending. The fallback clause is REQUIRED from 2026-08-07 forward.
