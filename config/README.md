# Configuration Guide

`openclaw.example.json` is a sanitized snapshot of a working configuration. Every credential has
been replaced with a `${PLACEHOLDER}`. **Never edit it in place** — copy it to your own config
path first.

```bash
cp config/openclaw.example.json ~/.openclaw/openclaw.json
```

## Blocks worth understanding

### `agents`

The team definition. `agents.entries` holds one block per agent:

| Key | Purpose |
|---|---|
| `workspace` | That agent's own directory. Agents do not share a workspace. |
| `model` | The agent's primary model. Per-agent, not global. |
| `identity` | Display name and role description. |
| `tools.exec` | Execution policy for that agent. |
| `heartbeat` | Cadence and prompt for autonomous runs. |
| `tts` | Optional per-agent voice override (see *Per-agent voice* below). |

`agents.defaults` holds shared settings: timeout, concurrency, compaction, and the subagent
timeout.

```json5
{
  agents: {
    defaults: {
      timeoutSeconds: 900,                 // whole-run limit
      maxConcurrent: 3,
      subagents: {
        runTimeoutSeconds: 1800,           // subagent run limit
        announceTimeoutMs: 600000
      }
    },
    ownership: "explicit"                  // agents are selected explicitly, not inferred
  }
}
```

**`timeoutSeconds` matters more than it looks.** A run that produces no visible output for the
whole window is aborted. A too-short value produces a failure that looks like a broken model; a
too-long value delays a genuine stall. Tune it against your own latency, and watch it if you run
local models.

### `models.providers`

This is the **only block that changes** if you use a different provider.

Ollama appears here as an *example*: it runs locally and costs nothing per token, which suited
this deployment. It is not required. OpenClaw supports 60+ providers — Anthropic, OpenAI, Google,
Groq, OpenRouter, Together, Fireworks, Bedrock, Azure, vLLM, and more. Any of them can serve these
agents. Full list: [docs.openclaw.ai/providers](https://docs.openclaw.ai/providers).

The example config declares two providers, both Ollama:

| Provider key | Points at | Serves |
|---|---|---|
| `ollama` | `http://host.docker.internal:11434` | Local Docker-hosted Ollama |
| `ollama-remote` | A LAN address | A second Ollama instance on the network |

To use a hosted provider instead, replace that block:

```json5
models: {
  mode: "replace",
  providers: {
    yourprovider: {
      baseUrl: "https://your-provider-endpoint",
      apiKey: "${YOUR_PROVIDER_KEY}",     // reference it from .env, never inline
      models: [
        { id: "your-model", contextWindow: 128000, maxTokens: 8192 }
      ]
    }
  }
}
```

Then point `agents.entries.<id>.model` at `yourprovider/your-model`.

Model entries carry `contextWindow`, `maxTokens`, cost metadata, and `params.num_ctx`. **Model
ids must match exactly what the provider reports** — a mismatch fails at call time, not at config
load, which is a much less obvious error. See `docs/lessons-learned.md` lesson 11.

### `gateway`

```json5
{
  gateway: {
    mode: "local",
    bind: "lan",        // listens on all interfaces; requires auth
    reload: { mode: "hybrid" }
  }
}
```

`bind: "lan"` exposes the gateway beyond loopback. That is required when a published container
port must reach it, but it also widens the attack surface. Keep gateway authentication enabled, and
firewall the port to a private network profile. Never expose it unauthenticated.

### `browser`

The browser tool attaches to an existing Chrome DevTools endpoint rather than launching its own
browser:

```json5
{
  browser: {
    defaultProfile: "remote",
    profiles: {
      remote: { cdpUrl: "http://<host-ip>:9222", attachOnly: true }
    }
  }
}
```

`attachOnly` means "attach, never launch." The endpoint must already exist.

One practical detail worth knowing: Chrome rejects a DevTools request whose `Host` header is a
hostname that is not `localhost`. If your container reaches the host by name, point the profile at
the **IP** instead — an IP host is accepted.

### `tools.exec`

```json5
{
  tools: {
    exec: {
      host: "gateway",
      security: "full",
      pathPrepend: ["/home/node/.openclaw/bin"]
    }
  }
}
```

`pathPrepend` is how you make custom binaries available without touching the system PATH — and,
importantly, how you survive a container rebuild that wipes non-mounted directories.

### `channels`

Optional chat surface. In this configuration only Discord is present, and it is disabled:

```json5
{
  channels: {
    discord: { enabled: false, token: "${YOUR_TOKEN}" }
  }
}
```

Enabling a channel also requires an **owner identity** for direct delivery:

```bash
openclaw config set commands.ownerAllowFrom '["discord:<your-user-id>"]'
```

Without an owner, proactive and scheduled messages have no route and are skipped.

### `talk` and `tts`

Speech output is split across two settings:

- `tts.provider` — how text becomes audio.
- `talk.provider` — which provider the client-side Talk session uses.

`talk.realtime.mode: "stt-tts"` means native speech recognition plus text-to-speech playback,
rather than a cloud realtime session. That keeps voice local and free.

**Per-agent voice** is a per-agent override. The local CLI provider accepts an `env` block, which
is how different agents can speak in different voices:

```json5
{
  agents: {
    entries: {
      rita: {
        tts: {
          providers: {
            "tts-local-cli": {
              env: { PIPER_VOICE: "/path/to/voice.onnx" }
            }
          }
        }
      }
    }
  }
}
```

## Sanitizing your own config

Never commit a real `openclaw.json`.

```bash
node scripts/sanitize-config.mjs ~/.openclaw/openclaw.json > config/openclaw.example.json
```

The script replaces credential-shaped values with placeholders and **refuses to write output** if
anything still looks live. It is deliberately conservative about what counts as a secret: URLs,
hostnames, and model identifiers are preserved so the example is still usable.

## Models to pull

```bash
ollama pull your-local-worker-model
ollama pull your-research-model
ollama pull your-marketing-model
ollama pull your-orchestrator-model
```

If you use a decision model, pull it separately and point `DECISION_MODEL` at the tag your server
actually exposes — the published name and the local tag are not always identical.
