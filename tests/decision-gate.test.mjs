import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GATE = path.join(ROOT, 'scripts', 'decision-gate.mjs');
const FAKE_HELPER = path.join(HERE, 'fixtures', 'decision-helper.mjs');

const QUESTIONS = JSON.stringify({
  go: { type: 'choice', instructions: 'go?', criteria: { go: 'yes', no_go: 'no', needs_more_evidence: 'unknown' } },
  primary: { type: 'noul', instructions: 'proceed?' },
  sufficient_evidence: { type: 'noul', instructions: 'enough evidence?' },
});

function runGate(args, extraEnv = {}) {
  const marker = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-test-'));
  const markerFile = path.join(marker, 'called');
  const r = spawnSync(process.execPath, [GATE, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      DECISION_HELPER: FAKE_HELPER,
      MARKER_FILE: markerFile,
      ...extraEnv,
    },
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, markerFile };
}

function fake(answers, extraEnv = {}) {
  return { FAKE_STDOUT: JSON.stringify({ model: 'fake-decision-model', answers }), ...extraEnv };
}

function runWith(answers, extraEnv = {}) {
  return runGate(['--state', 'state text', '--questions', QUESTIONS, '--decision-key', 'primary'], fake(answers, extraEnv));
}

function parse(r) {
  return JSON.parse(r.stdout);
}

test('--mandatory-fail => deterministic BLOCK, exit 0, helper NEVER called', () => {
  const r = runGate(['--state', 's', '--questions', QUESTIONS, '--mandatory-fail', 'budget-check']);
  assert.equal(r.status, 0);
  const out = parse(r);
  assert.equal(out.decision, 'BLOCK');
  assert.equal(out.source, 'deterministic');
  assert.match(out.reasons[0], /mandatory gate failed: budget-check/);
  assert.equal(fs.existsSync(r.markerFile), false, 'helper must not be called on mandatory fail');
});

test('noul 0.9 with sufficient evidence => APPROVE', () => {
  const r = runWith({
    primary: { noul: 0.9 },
    sufficient_evidence: { noul: 0.9 },
  });
  assert.equal(r.status, 0);
  const out = parse(r);
  assert.equal(out.decision, 'APPROVE');
  assert.equal(out.source, 'model');
});

test('noul 0.1 => BLOCK', () => {
  const r = runWith({
    primary: { noul: 0.1 },
    sufficient_evidence: { noul: 0.9 },
  });
  assert.equal(r.status, 0);
  assert.equal(parse(r).decision, 'BLOCK');
});

test('evidence below threshold but primary high => ESCALATE (evidence rule wins)', () => {
  const r = runWith({
    primary: { noul: 0.99 },
    sufficient_evidence: { noul: 0.2 },
  });
  assert.equal(r.status, 0);
  const out = parse(r);
  assert.equal(out.decision, 'ESCALATE');
  assert.equal(out.source, 'model');
  assert.match(out.reasons[0], /insufficient evidence/);
});

for (const [choice, expected] of [['go', 'APPROVE'], ['no_go', 'BLOCK'], ['needs_more_evidence', 'ESCALATE']]) {
  test(`choice ${choice} => ${expected}`, () => {
    const r = runGate(
      ['--state', 'state text', '--questions', QUESTIONS, '--decision-key', 'go'],
      fake({ go: { choice }, sufficient_evidence: { noul: 0.9 } })
    );
    assert.equal(r.status, 0);
    assert.equal(parse(r).decision, expected);
  });
}

test('helper exit 3 => ESCALATE source fallback, gate exits 3', () => {
  const r = runGate(['--state', 's', '--questions', QUESTIONS], { FAKE_EXIT: '3', MARKER_FILE: undefined });
  assert.equal(r.status, 3);
  const out = parse(r);
  assert.equal(out.decision, 'ESCALATE');
  assert.equal(out.source, 'fallback');
  assert.equal(out.decision_exit, 3);
});

test('helper exit 4 => ESCALATE, gate exits 4', () => {
  const r = runGate(['--state', 's', '--questions', QUESTIONS], { FAKE_EXIT: '4' });
  assert.equal(r.status, 4);
  const out = parse(r);
  assert.equal(out.decision, 'ESCALATE');
  assert.equal(out.source, 'fallback');
  assert.equal(out.decision_exit, 4);
});

test('helper prints invalid JSON => gate exit 4, never APPROVE', () => {
  const r = runGate(['--state', 's', '--questions', QUESTIONS], { FAKE_STDOUT: 'this is not json' });
  assert.equal(r.status, 4);
  assert.doesNotMatch(r.stdout, /APPROVE/);
  assert.doesNotMatch(r.stderr, /APPROVE/);
});

test('missing --state => usage exit 2', () => {
  const r = runGate(['--questions', QUESTIONS]);
  assert.equal(r.status, 2);
  assert.equal(r.stdout, '');
});

test('DECISION_APPROVE_AT override moves the boundary', () => {
  const answers = {
    primary: { noul: 0.4 },
    sufficient_evidence: { noul: 0.9 },
  };
  const def = runWith(answers); // default threshold 0.5 -> BLOCK
  assert.equal(parse(def).decision, 'BLOCK');
  const lowered = runWith(answers, { DECISION_APPROVE_AT: '0.3' }); // 0.4 >= 0.3 -> APPROVE
  assert.equal(parse(lowered).decision, 'APPROVE');
});

test('DECISION_EVIDENCE_AT override moves the boundary', () => {
  const answers = {
    primary: { noul: 0.9 },
    sufficient_evidence: { noul: 0.4 },
  };
  const def = runWith(answers); // default 0.5 -> ESCALATE
  assert.equal(parse(def).decision, 'ESCALATE');
  const lowered = runWith(answers, { DECISION_EVIDENCE_AT: '0.3' }); // 0.4 >= 0.3 -> APPROVE
  assert.equal(parse(lowered).decision, 'APPROVE');
});
