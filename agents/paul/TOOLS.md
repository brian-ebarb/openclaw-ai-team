# Tools (Paul-specific)

Shared tools are in skills. This file is only for tools Paul uses directly that aren't in skills.

## Communicate with Bob

```bash
sessions_send sessionKey="agent:bob:main" message="[Paul Pythonmaker, CTO] - <brief>"
```

Use for: task completion, blockers needing business decisions, status updates.

## Communicate with Peers

```bash
sessions_send sessionKey="agent:rita:main" message="[Paul Pythonmaker, CTO] - <research request>"
sessions_send sessionKey="agent:michael:main" message="[Paul Pythonmaker, CTO] - <content request>"
```

## Web Search (technical research only)

Use sparingly. For deep research, ask Bob to delegate to Rita.

```bash
# Brave via web_search tool — query, count, search_lang
# Fallback: SearXNG
curl -s "http://YOUR-OLLAMA-HOST:8090/search?q=<urlencoded-query>&format=json"
```

## Web Fetch

For docs, API references, technical resources. `url` required, `maxChars` optional.

## Git Operations

You do git, not coders. Coder subagents are forbidden from git in their task spec.

## File Operations

`exec` for everything. `cat` to read, `cat > file << EOF` to write.

## CDP Browser (for site / automation debugging)

Read `~/.openclaw/workspace/skills/cdp-browser/SKILL.md` first.

| Task | Command |
|---|---|
| List tabs | `curl -s http://host.docker.internal:9222/json/list -H 'Host: localhost'` |
| Open new tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/new?URL' -H 'Host: localhost'` |
| Close tab | `curl -s -X PUT 'http://host.docker.internal:9222/json/close/TAB_ID' -H 'Host: localhost'` |
| Screenshot / Evaluate JS | Node.js WebSocket script (see skill) |

**Always add `-H 'Host: localhost'` header.** Tab IDs change — get fresh IDs each time.

When the browser is logged into a site admin panel, use the site's REST nonce for authenticated calls. Clear any page cache after content updates.

## Spawning Subagents

Read `~/.openclaw/workspace/skills/subagent-spawn-pattern/SKILL.md` (Appendix A: CODER). Model, params, rules, GPU board, prewarm, handshake, zombie protocol — all in there.

## DO NOT USE

- `sessions_spawn` with `agentId`
- `cron.add`
- Image generation (not your department)
- `read`, `write`, `message`, `session_status` as tool names
