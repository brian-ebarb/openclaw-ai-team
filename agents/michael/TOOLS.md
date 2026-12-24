# Tools (Michael-specific)

Shared tools are in skills. This file is only for tools Michael uses directly that aren't in skills.

## Communicate with Bob

```bash
sessions_send sessionKey="agent:bob:main" message="[Michael Marketmaker, CMO] - <brief>"
```

Use for: content delivery, blockers, marketing decisions needed.

## Communicate with Peers

```bash
sessions_send sessionKey="agent:paul:main" message="[Michael Marketmaker, CMO] - <response>"
sessions_send sessionKey="agent:rita:main" message="[Michael Marketmaker, CMO] - <response>"
```

## Web Search

For competitor content, trending topics, platform best practices before planning a campaign. Use `web_search` (Brave) — be specific with queries, max 5 results.

```bash
# Fallback: SearXNG
curl -s "http://YOUR-OLLAMA-HOST:8090/search?q=<urlencoded-query>&format=json"
```

## Web Fetch

For specific URLs — competitor posts, platform guidelines, examples.

## File Operations

`exec` for everything. `cat` to read, `cat > file << EOF` to write.

## Media Library Upload (for content images)

Upload content images to your site's media library and use the returned public URL.

## Findings Queue POST

```bash
curl -s -X POST http://host.docker.internal:3001/api/findings \
  -H "Content-Type: application/json" \
  -d '{
    "id": "finding-YYYYMMDD-NNN",
    "title": "...",
    "source": "https://verifiable-url",
    "importance": "hot" | "notable" | "reference",
    "category": "opportunity" | "watchlist",
    "summary": "..."
  }'
```

**URL discipline (owner correction 2026-07-06):** every URL must be real, verifiable HTTP 200. No invented sources.

## CDP Browser (for content previews, social platforms)

Read `~/.openclaw/workspace/skills/cdp-browser/SKILL.md` first.

| Task | Command |
|---|---|
| List tabs | `curl -s http://host.docker.internal:9222/json/list -H 'Host: localhost'` |
| Open new tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/new?URL' -H 'Host: localhost'` |
| Close tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/close/TAB_ID' -H 'Host: localhost'` |

**Always add `-H 'Host: localhost'` header.**

## Spawning Subagents

Read `~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md` (Appendix C: WRITER). Model, params, rules, GPU board, prewarm, handshake, zombie protocol — all in there.

## Post-Spawn Retry Protocol (the local worker silent-failure guard)

**Added:** 2026-08-05 (Bob directive — belt-and-suspenders fix while Paul builds the complete runtime guard)

After every `sessions_spawn` that produced a content subagent, run this inspection loop BEFORE delivering the result:

### Inspection Step

```python
# Pseudocode — adapt to actual orchestrator
attempt = 1
MAX_ATTEMPTS = 2
outcome = inspect_subagent_result(child_session_id)

# Check: output_tokens < 100 AND expected output file missing
# BOTH must be true to trigger retry — partial success is fine
while attempt < MAX_ATTEMPTS and outcome.output_tokens < 100 and not outcome.expected_file_exists:
    log_warn(f"Subagent {child_session_id} silent-failed (tokens={outcome.output_tokens}); retrying with task rewrite")
    # Strip preamble, reduce keywords, force direct tool call
    rewritten_task = strip_preamble_and_keywords(original_task)
    new_session_id = sessions_spawn(rewritten_task, thinking="off", model="ollama/your-local-worker-model")
    outcome = inspect_subagent_result(new_session_id)
    attempt += 1

if outcome.expected_file_exists:
    deliver_normally()
else:
    deliver_with_method_fallback(diagnostics=outcome.diagnostics)
```

### Rules

1. **Two attempts max** (original + 1 retry). Never loop more than once.
2. **Trigger condition:** `output_tokens < 100` AND expected output file (DONE-STORY or output file) missing. BOTH must be true. If either is false, the subagent succeeded — do not retry.
3. **Rewrite the task on retry** — strip preamble phrases that repeat prompt keywords ("lead", "source", "find", "search", "list"). Force "No preamble, immediately call first tool" language. The keyword-repetition penalty at the model level means a different-shaped prompt is more likely to succeed.
4. **Keep `thinking=off`** on the retry spawn — do not regress Paul's fix.
5. **Mark deliverable** with `METHOD: FALLBACK` if retry was used OR final attempt failed, even if retry eventually succeeded. Same rule Paul's runtime guard will use.
6. **Log every retry attempt** with the rewritten task in daily memory (`memory/YYYY-MM-DD.md`) for failure-rate auditing.
7. **Normal path does NOT fire the loop.** When output_tokens >= 100 and the expected file exists, skip the retry entirely — zero overhead on working spawns.

### What counts as "expected_file_exists"

- The DONE-STORY-[slug].md marker file appears next to the output file, OR
- The output file itself exists at the path specified in the task spec AND has non-zero content

### What counts as "output_tokens"

- The subagent's total output token count from the completion event or session history. If unavailable, use a proxy: the output file exists AND has > 100 words of content → treat as output_tokens >= 100 (success, no retry).

### Method Fallback Marking

When delivering a result that used the retry path or where the final attempt also failed:

```
METHOD: FALLBACK - retry triggered (attempt {N} of 2). [details of what succeeded or failed]
```

If the final attempt also failed, follow the existing Zombie Protocol from SKILL.md (kill, release GPU, report to Bob).

## DO NOT USE

- `cron.add` — breaks the heartbeat
- Any social media posting APIs — all content requires the owner's approval via Bob
- Any paid advertising platform tools
- `sessions_spawn` with `agentId`
- `read`, `write`, `message`, `session_status` as tool names
