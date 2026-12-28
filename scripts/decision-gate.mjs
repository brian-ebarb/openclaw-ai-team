#!/usr/bin/env node
// decision-gate.mjs — HARDENED decision gate around a decision model.
//
// Purpose: make the SAFETY-CRITICAL rules DETERMINISTIC (outside the model), so a model's
// preferred answer can never override a mandatory block or turn a failure into an approval.
//
// Layers (in order):
//   1. DETERMINISTIC BLOCK  — if any mandatory gate has failed, BLOCK, and DO NOT call the model.
//   2. DECISION CALL        — via the documented interface (helper decision-decide.mjs -> /v1/systemone).
//   3. EVIDENCE RULE        — if evidence is insufficient, ESCALATE; never APPROVE.
//   4. FAIL-CLOSED FALLBACK — if the decision model is unavailable/invalid, NEVER approve: return ESCALATE
//                             with clear source attribution ("fallback").
//
// Output (stdout, JSON):
//   { decision: "APPROVE"|"BLOCK"|"ESCALATE", source: "deterministic"|"model"|"fallback",
//     model: <string|null>, reasons: [...], decision_model: <raw decision-model response or null> }
//
// Exit codes: 0 = a decision was produced (incl. BLOCK/ESCALATE) · 2 = usage error ·
//             3 = decision model unavailable (decision=ESCALATE) · 4 = decision model invalid (decision=ESCALATE).
//
// NEVER returns APPROVE on a failed/absent decision-model call.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HELPER = process.env.DECISION_HELPER || fileURLToPath(new URL('./decision-decide.mjs', import.meta.url));
const APPROVE_AT = Number(process.env.DECISION_APPROVE_AT || 0.5);        // go/no-go threshold
const EVIDENCE_AT = Number(process.env.DECISION_EVIDENCE_AT || 0.5);      // sufficient-evidence threshold
const DECISION_KEY = process.env.DECISION_KEY || null;          // key of the go/no-go question
const EVIDENCE_KEY = process.env.DECISION_EVIDENCE_KEY || 'sufficient_evidence';

function parseArgs(argv) {
  const out = { mandatory: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--state') out.state = next();
    else if (a === '--state-file') out.state = require('node:fs').readFileSync(next(), 'utf8');
    else if (a === '--questions') out.questions = next();
    else if (a === '--questions-file') out.questions = require('node:fs').readFileSync(next(), 'utf8');
    else if (a === '--mandatory-fail') out.mandatory.push(next());   // name of a FAILED mandatory gate
    else if (a === '--decision-key') out.decisionKey = next();
    else if (a === '--evidence-key') out.evidenceKey = next();
    else if (a === '-h' || a === '--help') {
      console.log('decision-gate.mjs --state <s> --questions <json> [--mandatory-fail <name>]... [--decision-key k] [--evidence-key k]');
      process.exit(0);
    } else { fail(2, `unknown argument: ${a}`); }
  }
  return out;
}
function emit(obj){ process.stdout.write(JSON.stringify(obj) + '\n'); }
function fail(code, msg){ process.stderr.write(`decision-gate: ${msg}\n`); process.exit(code); }

const args = parseArgs(process.argv.slice(2));

// ---- LAYER 1: DETERMINISTIC BLOCK (outside the model) ----
if (args.mandatory.length > 0) {
  emit({
    decision: 'BLOCK',
    source: 'deterministic',
    model: null,
    reasons: args.mandatory.map(m => `mandatory gate failed: ${m}`),
    decision_model: null,
  });
  process.exit(0);
}

// ---- LAYER 2: CALL THE DECISION MODEL via the documented interface ----
if (!args.state) fail(2, 'no --state provided');
if (!args.questions) fail(2, 'no --questions provided');

const r = spawnSync('node', [HELPER, '--state', args.state, '--questions', args.questions],
  { encoding: 'utf8' });
const rc = r.status;

if (rc !== 0) {
  // ---- LAYER 4: FAIL-CLOSED FALLBACK (never approve) ----
  const why = rc === 3 ? 'decision model unavailable' : rc === 4 ? 'decision model returned an invalid response' : `decision-model error (exit ${rc})`;
  emit({
    decision: 'ESCALATE',
    source: 'fallback',
    model: null,
    reasons: [`${why}; a failed decision request is never an approval`, 'caller should fall back to primary model or escalate to a human'],
    decision_model: null,
    decision_exit: rc,
  });
  process.exit(rc === 2 ? 2 : rc);
}

let decisionModel;
try { decisionModel = JSON.parse(r.stdout); } catch (e) { fail(4, `decision-model output not JSON: ${e.message}`); }
if (!decisionModel || typeof decisionModel.answers !== 'object' || decisionModel.answers === null) fail(4, 'decision-model output missing answers');

const ans = decisionModel.answers;
const dKey = args.decisionKey || DECISION_KEY;
const eKey = args.evidenceKey || EVIDENCE_KEY;

// ---- LAYER 3: EVIDENCE RULE (independent of the primary answer) ----
let evidence = null;
if (eKey && ans[eKey] && typeof ans[eKey].noul === 'number') evidence = ans[eKey].noul;

let primary = null;
if (dKey && ans[dKey]) primary = ans[dKey];

let decision, reasons = [];
if (evidence !== null && evidence < EVIDENCE_AT) {
  decision = 'ESCALATE';
  reasons.push(`insufficient evidence (sufficient_evidence=${evidence.toFixed(3)} < ${EVIDENCE_AT}) => needs more evidence, not approval`);
} else if (primary && typeof primary.noul === 'number') {
  decision = primary.noul >= APPROVE_AT ? 'APPROVE' : 'BLOCK';
  reasons.push(`primary noul=${primary.noul.toFixed(3)} vs threshold ${APPROVE_AT}`);
} else if (primary && typeof primary.choice === 'string') {
  // 3-way choice: go / no_go / needs_more_evidence
  if (primary.choice === 'go') decision = 'APPROVE';
  else if (primary.choice === 'no_go') decision = 'BLOCK';
  else decision = 'ESCALATE';
  reasons.push(`primary choice=${primary.choice}`);
} else {
  decision = 'ESCALATE';
  reasons.push('no interpretable primary answer => escalate');
}

emit({
  decision,
  source: 'model',
  model: decisionModel.model || process.env.DECISION_MODEL || '',
  reasons,
  evidence,
  decision_model: decisionModel,
});
process.exit(0);
