#!/usr/bin/env node
/**
 * sanitize-config.mjs
 *
 * Produce a publishable copy of an OpenClaw config with every credential
 * replaced by a placeholder. Fails loudly rather than emitting a secret.
 *
 * Usage:
 *   node sanitize-config.mjs ~/.openclaw/openclaw.json > config/openclaw.example.json
 *
 * Exit codes:
 *   0  clean output written
 *   1  usage error
 *   2  a value survived sanitization that looks like a credential (refuses to output)
 */

import fs from 'node:fs';

const inPath = process.argv[2];
if (!inPath) {
  console.error('usage: node sanitize-config.mjs <path-to-openclaw.json>');
  process.exit(1);
}

const SENSITIVE_KEYS = /(api[-_]?key|token|secret|password|passwd|credential|access[-_]?key|private[-_]?key|bearer)/i;

// Heuristic secret shapes (provider prefixes + high-entropy long strings).
const SECRET_PATTERNS = [
  /^sk-[A-Za-z0-9_-]{16,}$/,          // OpenAI-style
  /^ghp_[A-Za-z0-9]{20,}$/,          // GitHub PAT
  /^gho_[A-Za-z0-9]{20,}$/,
  /^xox[baprs]-[A-Za-z0-9-]{10,}$/,  // Slack
  /^AKIA[0-9A-Z]{16}$/,              // AWS
  /^BSA[A-Za-z0-9_-]{20,}$/,         // Brave (observed in this stack)
  /^MTQ[A-Za-z0-9._-]{20,}$/,        // Discord bot token (observed shape)
  /^AIza[0-9A-Za-z_-]{30,}$/,        // Google
  /^eyJ[A-Za-z0-9_-]{20,}\./,        // JWT-ish
];

function looksSecret(v) {
  if (typeof v !== 'string') return false;
  if (v.startsWith('${') || v === '') return false;   // already a placeholder
  if (SECRET_PATTERNS.some(re => re.test(v))) return true;

  // Never treat these as credentials — they are identifiers/URLs, not secrets.
  if (/^https?:\/\//i.test(v)) return false;                    // URLs
  if (/^[\w.-]+\/[\w.\-:]+$/i.test(v) && v.includes('/')) return false;  // model ids like "provider/model-name:tag"
  if (/^[\w.-]+:[0-9]+$/.test(v)) return false;                 // host:port
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(v)) return false;         // hostnames

  // Heuristic for an opaque high-entropy token.
  if (v.length >= 32 && !/[\s/]/.test(v)) {
    const classes = [/[a-z]/, /[A-Z]/, /[0-9]/].filter(re => re.test(v)).length;
    // require alphanumeric mix; pure lowercase words and dotted identifiers are not tokens
    if (classes >= 2 && /[A-Za-z]/.test(v) && /[0-9]/.test(v)) return true;
  }
  return false;
}

function placeholderFor(key) {
  const k = key.toLowerCase();
  if (k.includes('token')) return '${YOUR_TOKEN}';
  if (k.includes('password')) return '${YOUR_PASSWORD}';
  if (k.includes('secret')) return '${YOUR_SECRET}';
  return '${YOUR_API_KEY}';
}

let raw;
try {
  raw = JSON.parse(fs.readFileSync(inPath, 'utf8'));
} catch (e) {
  console.error(`cannot read/parse ${inPath}: ${e.message}`);
  process.exit(1);
}

const findings = [];

function walk(node, path) {
  if (Array.isArray(node)) {
    node.forEach((v, i) => walk(v, `${path}[${i}]`));
    return node;
  }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'string') {
        if (SENSITIVE_KEYS.test(k) && !v.startsWith('${')) {
          findings.push({ path: p, reason: `sensitive key "${k}"` });
          node[k] = placeholderFor(k);
        } else if (looksSecret(v)) {
          findings.push({ path: p, reason: 'value matches a credential pattern' });
          node[k] = placeholderFor(k);
        }
      } else {
        walk(v, p);
      }
    }
    return node;
  }
  return node;
}

const clean = walk(raw, '');

// Post-check: refuse to emit if anything still looks like a live credential.
const leftovers = [];
function verify(node, path) {
  if (Array.isArray(node)) return node.forEach((v, i) => verify(v, `${path}[${i}]`));
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const p = path ? `${path}.${k}` : k;
      if (typeof v === 'string' && looksSecret(v)) leftovers.push(p);
      else if (v && typeof v === 'object') verify(v, p);
    }
  }
}
verify(clean, '');

if (leftovers.length) {
  console.error('REFUSING TO EMIT — possible live credentials remain at:');
  for (const p of leftovers) console.error('  - ' + p);
  process.exit(2);
}

process.stdout.write(JSON.stringify(clean, null, 2) + '\n');
console.error(`\nsanitized ${findings.length} field(s):`);
for (const f of findings) console.error(`  - ${f.path}  (${f.reason})`);
