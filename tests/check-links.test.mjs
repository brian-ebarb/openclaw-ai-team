import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'check-links.py');

test('check-links.py exits 0 on the current repo', () => {
  const r = spawnSync('python3', [SCRIPT], { encoding: 'utf8', cwd: ROOT });
  assert.equal(r.status, 0, `broken links:\n${r.stdout}`);
});
