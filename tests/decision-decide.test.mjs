import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'decision-decide.mjs');

const QUESTIONS = JSON.stringify({
  go: { type: 'noul', instructions: 'proceed?' },
});

function run(args, env = {}) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: 'utf8',
    env: { ...process.env, DECISION_MODEL: 'fake:local', ...env },
  });
}

test('no --state => usage exit 2, no approval-looking output', () => {
  const r = run(['--questions', QUESTIONS], { DECISION_ENDPOINT: 'http://127.0.0.1:1/v1/systemone' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /state/);
  assert.doesNotMatch(r.stdout, /APPROVE/);
});

test('closed endpoint => non-zero exit and NO output that looks like an approval', () => {
  // Port 1 on loopback is not listening; request fails fast with ECONNREFUSED.
  const r = run(['--state', 'evidence', '--questions', QUESTIONS], {
    DECISION_ENDPOINT: 'http://127.0.0.1:1/v1/systemone',
  });
  assert.notEqual(r.status, 0);
  assert.equal(r.stdout, '');
  assert.doesNotMatch(r.stderr, /APPROVE/);
  assert.doesNotMatch(r.stdout, /APPROVE/);
});

test('valid stub endpoint => exit 0 and the response JSON printed', async () => {
  const answers = { go: { noul: 0.91 } };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const parsed = JSON.parse(body);
      assert.equal(parsed.model, 'fake:local');
      assert.equal(parsed.state, 'evidence');
      assert.ok(parsed.questions.go);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ model: 'fake:local', answers }));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    // spawn (not spawnSync): spawnSync blocks the parent event loop so the stub
    // server could never answer its own request.
    const proc = spawn(process.execPath, [SCRIPT, '--state', 'evidence', '--questions', QUESTIONS], {
      env: { ...process.env, DECISION_MODEL: 'fake:local', DECISION_ENDPOINT: `http://127.0.0.1:${port}/v1/systemone` },
    });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (c) => (stdout += c));
    proc.stderr.on('data', (c) => (stderr += c));
    const status = await new Promise((resolve) => proc.on('exit', resolve));
    assert.equal(status, 0, `stderr: ${stderr}`);
    const out = JSON.parse(stdout);
    assert.deepEqual(out.answers, answers);
    assert.equal(out.model, 'fake:local');
  } finally {
    server.close();
  }
});
