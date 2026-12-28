#!/usr/bin/env node
// Fake decision helper for tests/decision-gate.test.mjs.
// Mimics the decision-decide.mjs interface (argv --state/--questions accepted and ignored).
//
// Env knobs:
//   FAKE_EXIT    exit code (default 0)
//   FAKE_STDOUT  stdout payload (default: a minimal valid responses-shaped JSON)
//   MARKER_FILE  if set, write a marker file on EVERY invocation so the test can
//                assert the real gate either called or never called this helper.
import fs from 'node:fs';

if (process.env.MARKER_FILE) {
  fs.writeFileSync(process.env.MARKER_FILE, `called pid=${process.pid}`);
}

const code = Number(process.env.FAKE_EXIT || 0);
process.stdout.write(
  process.env.FAKE_STDOUT ||
    JSON.stringify({ model: 'fake-decision-model', answers: {} })
);
process.exit(code);
