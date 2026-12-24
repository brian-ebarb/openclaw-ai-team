---
name: cdp-browser
description: Use Chrome DevTools Protocol (CDP) to interact with web pages in the local browser. Use when you need to view page content, take screenshots, evaluate JavaScript, modify pages, or interact with a site admin panel on the local network. Triggers on: "check the browser", "view the page", "screenshot", "inspect the page", "CDP", "open browser", "see what it looks like", "verify the layout", "check the preview".
---

# CDP Browser Control

Interact with the local Chrome browser via Chrome DevTools Protocol.

## Connection Details

**2026-10-18 update:** the CDP proxy on `localhost:9224` is RETIRED. Use the host IP directly.
`YOUR-BROWSER-RELAY-HOST` is the Docker Desktop gateway = what `host.docker.internal` resolves to. Chrome
rejects a *hostname* Host header but accepts an **IP**, so the IP works with no proxy and no Host
override. The `browser` tool's `remote` profile already points here (`browser.profiles.remote.cdpUrl`).

- **CDP endpoint:** `http://YOUR-BROWSER-RELAY:9222` (an IP Host — no `Host: localhost` header needed; Chrome rejects hostnames but accepts IPs)
- **WebSocket protocol:** Connect to tab-specific `webSocketDebuggerUrl`
- **Node.js `ws` module:** `/home/node/.openclaw/node_modules/ws/index.js`
- **Browser is launched** by the owner's startup script with `--remote-debugging-port=9222`

## Quick Start

### 1. List Open Tabs

```bash
curl -s http://YOUR-BROWSER-RELAY:9222/json/list
```

Returns JSON array of tabs with `id`, `title`, `url`, `webSocketDebuggerUrl`.

### 2. Open a New Tab

```bash
curl -s -X PUT "http://YOUR-BROWSER-RELAY:9222/json/new?https://www.google.com"
```

Returns JSON with the new tab's `id`. **Must use PUT** (not GET — GET returns 405).

### 3. Close a Tab

```bash
curl -s -X PUT "http://YOUR-BROWSER-RELAY:9222/json/close/TAB_ID"
```

```javascript
const WebSocket = require('/home/node/.openclaw/node_modules/ws/index.js');

async function main() {
  // Get target tab — replace TAB_ID with actual tab ID from /json/list
  const WS_URL = 'ws://YOUR-BROWSER-RELAY-HOST:9222/devtools/page/TAB_ID';
  const ws = new WebSocket(WS_URL);
  let msgId = 0;
  const pending = new Map();
  
  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  
  await new Promise((resolve, reject) => { ws.on('open', resolve); ws.on('error', reject); });
  
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++msgId; pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  
  const evaluate = (expr) => send('Runtime.evaluate', { 
    expression: expr, awaitPromise: true, returnByValue: true 
  });

  // Navigate
  await send('Page.navigate', { url: 'http://example.com' });
  
  // Evaluate JS
  const result = await evaluate('document.title');
  console.log(result.result?.value);
  
  ws.close();
}
main().catch(console.error);
```

### 3. Take a Screenshot

```javascript
const screenshot = await send('Page.captureScreenshot', { format: 'png' });
const buf = Buffer.from(screenshot.data, 'base64');
require('fs').writeFileSync('/tmp/screenshot.png', buf);
```

### 4. Evaluate JavaScript on Page

Use `Runtime.evaluate` with `awaitPromise: true` and `returnByValue: true` for async operations:

```javascript
const result = await evaluate(`(async () => {
  const resp = await fetch('/wp-json/wp/v2/pages?per_page=5');
  return JSON.stringify(await resp.json());
})()`);
console.log(result.result?.value);
```

### 5. Site REST API via CDP

When the browser is logged into a site admin panel, use the site's REST nonce for authenticated requests:

```javascript
const nonce = await evaluate('window.wpApiSettings.nonce');
const content = await evaluate(`(async () => {
  const resp = await fetch('/wp-json/wp/v2/pages/PAGE_ID?context=edit&_fields=content', {
    headers: {'X-WP-Nonce': '${nonce}'}
  });
  const data = await resp.json();
  return data.content.raw;
})()`);
```

## Important Notes

- **No `Host: localhost` header needed** — the endpoint is an IP, and Chrome accepts IP hosts. (Only *hostname* hosts like `host.docker.internal` are rejected.)
- **Tab IDs change** when tabs are closed/reopened — always get fresh IDs from `/json/list`
- **WebSocket URL format:** `ws://YOUR-BROWSER-RELAY-HOST:9222/devtools/page/TAB_ID`
- **Prefer the `browser` tool** (`action="tabs|open|navigate|act|snapshot"`, `profile="remote"`) — it attaches to this same host Chrome and is simpler than hand-rolled WebSocket scripts. Use raw CDP only when the tool can't do the job.
- **The `browser` tool** DOES work (attaches to the host Chrome via the `remote` profile). It is the preferred path; raw CDP WebSocket is the fallback.
- **Page cache:** After updating site content, clear the page cache if the theme/builder caches pages.

## Common Tasks

### Check if a page has specific elements

```javascript
const result = await evaluate(`
  (function() {
    const blurbs = document.querySelectorAll('.et_pb_blurb');
    let left = 0, top = 0;
    blurbs.forEach(b => {
      if (b.classList.contains('et_pb_blurb_position_left')) left++;
      else top++;
    });
    return JSON.stringify({total: blurbs.length, left, top});
  })()
`);
```

### Update site page content via REST API

```javascript
const nonce = await evaluate('window.wpApiSettings.nonce');
await send('Runtime.evaluate', {
  expression: `(async () => {
    const resp = await fetch('/wp-json/wp/v2/pages/PAGE_ID?context=edit&_fields=content', {
      headers: {'X-WP-Nonce': '${nonce}'}
    });
    const data = await resp.json();
    return data.content.raw;
  })()`,
  awaitPromise: true, returnByValue: true
});
```