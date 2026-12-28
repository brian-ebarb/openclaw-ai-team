import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'sanitize-config.mjs');

function writeTempConfig(obj) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sanitize-test-'));
  const file = path.join(dir, 'config.json');
  fs.writeFileSync(file, JSON.stringify(obj, null, 2));
  return file;
}

function run(inPath) {
  const r = spawnSync(process.execPath, [SCRIPT, inPath], { encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

test('sanitizes secrets to the right placeholder kinds, keeps non-secrets, exit 0', () => {
  const input = {
    gateway: {
      apiKey: 'sk-abc…5678',
      authToken: 'plain-value-but-sensitive-key',
      password: 'hunter2-short',
    },
    provider: {
      baseUrl: 'https://example.com/api',
      model: 'anthropic/claude-sonnet-4:latest',
      host: '192.168.1.10:11434',
      hostname: 'router.local',
    },
    alreadySanitized: '${YOUR_TOKEN}',
  };
  const file = writeTempConfig(input);
  const r = run(file);
  assert.equal(r.status, 0, `stderr: ${r.stderr}`);

  // stdout must be valid JSON
  const out = JSON.parse(r.stdout);

  // Secrets replaced by the right placeholder kind (key-name driven)
  assert.equal(out.gateway.apiKey, '${YOUR_API_KEY}');
  assert.equal(out.gateway.authToken, '${YOUR_TOKEN}');
  assert.equal(out.gateway.password, '${YOUR_PASSWORD}');

  // Non-secrets untouched
  assert.equal(out.provider.baseUrl, 'https://example.com/api');
  assert.equal(out.provider.model, 'anthropic/claude-sonnet-4:latest');
  assert.equal(out.provider.host, '192.168.1.10:11434');
  assert.equal(out.provider.hostname, 'router.local');
  assert.equal(out.alreadySanitized, '${YOUR_TOKEN}');

  // Findings reported on stderr
  assert.match(r.stderr, /sanitized 3 field\(s\)/);
});

test('secret-shaped value under a non-sensitive key is also replaced', () => {
  const file = writeTempConfig({ notes: 'ghp_' + 'x'.repeat(36) });
  const r = run(file);
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout);
  assert.equal(out.notes, '${YOUR_API_KEY}'); // not token/password/secret in key -> api-key default
});

test('missing arg => usage exit 1', () => {
  const r = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /usage/i);
});

test('unparseable input file => exit 1', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sanitize-test-'));
  const file = path.join(dir, 'bad.json');
  fs.writeFileSync(file, '{ not json');
  const r = run(file);
  assert.equal(r.status, 1);
});
