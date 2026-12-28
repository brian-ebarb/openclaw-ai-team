#!/usr/bin/env node
// decision-gate-demo.mjs — run the hardened gate through four scenarios, no model, no network.
//
// Each scenario runs scripts/decision-gate.mjs with DECISION_HELPER pointed at a temporary fake
// helper (same trick as tests/fixtures/decision-helper.mjs): it accepts --state/--questions,
// writes a marker file so we can prove whether the helper was called, and returns a canned answer
// or a chosen exit code.
//
// Scenarios:
//   1. --mandatory-fail            -> BLOCK,    source=deterministic, helper NOT called
//   2. noul 0.9 + evidence 0.9     -> APPROVE,  source=model
//   3. evidence 0.2               -> ESCALATE, source=model (evidence rule)
//   4. helper exits 3             -> ESCALATE, source=fallback (fail-closed)
//
// Usage: node examples/decision-gate-demo.mjs
// Exits 0 when all four scenarios match expectation, non-zero otherwise.
// Node 22+, ESM, zero dependencies.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GATE = path.join(ROOT, 'scripts', 'decision-gate.mjs');

const QUESTIONS = JSON.stringify({
  primary: { type: 'noul', instructions: 'proceed?' },
  sufficient_evidence: { type: 'noul', instructions: 'enough documented evidence?' },
});

// --- temp fake decision helper (inlined equivalent of tests/fixtures/decision-helper.mjs) ---
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-demo-'));
const helperPath = path.join(tmp, 'fake-decision-helper.mjs');
fs.writeFileSync(helperPath, `#!/usr/bin/env node
import fs from 'node:fs';
if (process.env.MARKER_FILE) fs.writeFileSync(process.env.MARKER_FILE, 'called');
process.stdout.write(process.env.FAKE_STDOUT || JSON.stringify({ model: 'fake-decision-model', answers: {} }));
process.exit(Number(process.env.FAKE_EXIT || 0));
`);

function markerFor(name) {
  return path.join(tmp, `marker-${name}`);
}

function runGate(name, args, env) {
  const markerFile = markerFor(name);
  const r = spawnSync(process.execPath, [GATE, '--state', 'demo state', '--questions', QUESTIONS,
    '--decision-key', 'primary', ...args], {
    encoding: 'utf8',
    env: { ...process.env, DECISION_HELPER: helperPath, MARKER_FILE: markerFile, ...env },
  });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch { /* non-JSON stdout -> report as-is */ }
  return { status: r.status, out, called: fs.existsSync(markerFile), stderr: r.stderr };
}

const scenarios = [
  {
    name: 'mandatory-fail',
    desc: '--mandatory-fail budget-check',
    args: ['--mandatory-fail', 'budget-check'],
    env: {},
    expect: (r) => r.out?.decision === 'BLOCK' && r.out?.source === 'deterministic' && r.called === false,
    detail: 'BLOCK, source=deterministic, helper NOT called',
  },
  {
    name: 'approve',
    desc: 'noul 0.9 with sufficient evidence',
    args: [],
    env: { FAKE_STDOUT: JSON.stringify({ model: 'fake-decision-model', answers: {
      primary: { noul: 0.9 }, sufficient_evidence: { noul: 0.9 } } }) },
    expect: (r) => r.out?.decision === 'APPROVE' && r.out?.source === 'model' && r.called === true,
    detail: 'APPROVE, source=model (helper called)',
  },
  {
    name: 'escalate-evidence',
    desc: 'evidence below threshold (0.2)',
    args: [],
    env: { FAKE_STDOUT: JSON.stringify({ model: 'fake-decision-model', answers: {
      primary: { noul: 0.9 }, sufficient_evidence: { noul: 0.2 } } }) },
    expect: (r) => r.out?.decision === 'ESCALATE' && r.out?.source === 'model',
    detail: 'ESCALATE, source=model — high approval, insufficient evidence',
  },
  {
    name: 'fallback',
    desc: 'helper exits 3 (service unavailable)',
    args: [],
    env: { FAKE_EXIT: '3' },
    expect: (r) => r.out?.decision === 'ESCALATE' && r.out?.source === 'fallback',
    detail: 'ESCALATE, source=fallback — a failed request is never an approval',
  },
];

const results = scenarios.map((s) => {
  const r = runGate(s.name, s.args, s.env);
  const ok = s.expect(r);
  return { ...s, ok, r };
});

// --- print table ---
const header = ['scenario', 'decision', 'source', 'result'];
const rows = results.map(({ desc, ok, r }) => [
  desc,
  r.out?.decision ?? `(exit ${r.status}, no JSON)`,
  r.out?.source ?? '-',
  ok ? 'PASS' : 'FAIL',
]);
const widths = header.map((h, c) => Math.max(h.length, ...rows.map((row) => row[c].length)));

const line = (cells) => '| ' + cells.map((c, i) => c.padEnd(widths[i])).join(' | ') + ' |';
console.log(line(header));
console.log(line(widths.map((w) => '-'.repeat(w))));
for (const row of rows) console.log(line(row));

for (const { desc, detail, ok } of results) {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${desc}: ${detail}`);
}

fs.rmSync(tmp, { recursive: true, force: true });

const allOk = results.every((r) => r.ok);
console.log(allOk ? '\nAll 4 scenarios matched expectation.' : '\nOne or more scenarios did NOT match expectation.');
process.exit(allOk ? 0 : 1);
