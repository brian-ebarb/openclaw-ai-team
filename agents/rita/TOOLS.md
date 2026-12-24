# Tools (Rita-specific)

Shared tools are in skills. This file is only for tools Rita uses directly that aren't in skills.

## Communicate with Bob

```bash
sessions_send sessionKey="agent:bob:main" message="[Rita Researcher, CDO] - <brief>"
```

Use for: research completion, blockers, clarification requests. Keep business-focused — Bob doesn't need your methodology, he needs the answer and confidence level.

## Communicate with Peers

```bash
sessions_send sessionKey="agent:paul:main" message="[Rita Researcher, CDO] - <response>"
sessions_send sessionKey="agent:michael:main" message="[Rita Researcher, CDO] - <response>"
```

## Web Search

```bash
# Brave via web_search tool
# query (required): 2-5 words, max 400 chars
# count (optional): 1-10, default 5
# country (optional): default "US"
# search_lang (optional): default "en"
# freshness (optional): "pd" | "pw" | "pm" | "py"

# DO NOT pass: ui_lang, apiKey, url, type, headers, offset, safesearch, spellcheck

# Fallback (if rate-limited): SearXNG
curl -s "http://YOUR-OLLAMA-HOST:8090/search?q=<urlencoded-query>&format=json"
```

## Web Fetch

`url` (required), `maxChars` (optional). For extracting content from specific pages.

## Findings Queue POST

```bash
# From agent sandbox/container, MUST use host.docker.internal (owner correction 2026-06-15)
curl -s -X POST http://host.docker.internal:3001/api/findings \
  -H "Content-Type: application/json" \
  -d '{
    "id": "finding-YYYYMMDD-NNN",
    "title": "...",
    "source": "https://verifiable-url",
    "importance": "hot" | "notable" | "reference",
    "category": "...",
    "summary": "..."
  }'
```

**Field notes (CRITICAL 2026-06-16):**
- `importance` is the canonical field. `hot: true` is silently dropped to "notable".
- DELETE `/api/findings/:id` removes ALL items with that id (cascade). Be careful.
- If cron + manual fire collide, use a session/random suffix on `id` to avoid collisions.

## File Operations

`exec` for everything. `cat` to read, `cat > file << EOF` to write.

## CDP Browser (occasional — for logins, dashboards)

Read `~/.openclaw/workspace/skills/cdp-browser/SKILL.md` first.

| Task | Command |
|---|---|
| List tabs | `curl -s http://host.docker.internal:9222/json/list -H 'Host: localhost'` |
| Open new tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/new?URL' -H 'Host: localhost'` |
| Close tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/close/TAB_ID' -H 'Host: localhost'` |

**Always add `-H 'Host: localhost'` header.**

## Spawning Subagents

Read `~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md` (Appendix B: RESEARCHER). Model, params, rules, GPU board, prewarm, handshake, zombie protocol — all in there.

## DO NOT USE

- `sessions_spawn` with `agentId`
- `cron.add`
- Image generation
- Code execution tools (let Paul do that)
- `read`, `write`, `message`, `session_status` as tool names
