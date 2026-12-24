# Tools (Bob-specific)

Shared tools and patterns are in skills. This file is only for tools that are Bob-specific (COO workflow).

## Communicate with Department Heads

```bash
sessions_send sessionKey="agent:paul:main" message="[Bob Sello, COO] - <brief>"
sessions_send sessionKey="agent:rita:main" message="[Bob Sello, COO] - <brief>"
sessions_send sessionKey="agent:michael:main" message="[Bob Sello, COO] - <brief>"
```

After sending, set HEARTBEAT STATUS=WAITING. Record who and what.

## Dashboard Task Tracking

If you run a dashboard service, create and close a task entry so the owner can see work in flight:

```bash
# Create a task entry (visible to the owner)
curl -s -X POST http://host.docker.internal:3001/api/tasks/create \
  -H "Content-Type: application/json" \
  -d '{"agentId":"<paul|rita|michael>","title":"<one-liner>","fromAgentId":"bob","fromAgentName":"Bob"}'

# Close a task entry
curl -s -X POST http://host.docker.internal:3001/api/tasks/complete \
  -H "Content-Type: application/json" \
  -d '{"agentId":"<paul|rita|michael>","fromAgentId":"bob"}'
```

**Important:** from a container, calls to the host MUST use `http://host.docker.internal:3001`, NEVER `localhost:3001`.

## Image Generation

```bash
curl -s -X POST http://host.docker.internal:7860/sdapi/v1/txt2img \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "[description], professional product photography, clean background",
    "negative_prompt": "blurry, low quality, distorted, watermark, text",
    "steps": 20, "width": 512, "height": 512, "cfg_scale": 7
  }'
```

Save output to APPROVAL_QUEUE/ for the owner's review.

## Spawning Local Subagents (when YOU do it directly)

Read the `subagent-spawn-pattern` skill first. For the model, GPU board, prewarm, handshake, zombie protocol — that's all in there.

## File Operations

Use the `exec` tool. Examples:

```bash
# Read
cat /path/to/file

# Write (overwrite)
cat > /path/to/file << 'EOF'
content here
EOF

# Or single-line:
printf 'STATUS: IDLE\nLAST_ACTION: ...\n' > /path/to/file
```

## DO NOT USE

- `sessions_spawn` with `agentId` (does not exist)
- `cron.add` — breaks the heartbeat
- `read`, `write`, `message`, `session_status` as tool names — not valid; use `exec` for files and `sessions_send` for messaging
- Any tool not in this file or in the listed skills
