#!/usr/bin/env node
// decision-decide.mjs — call a decision model through Ollama's /v1/systemone API
//
// A decision model is a specialized non-chat model that scores typed questions over supplied
// state in a single pass, returning probabilities with zero output tokens. It is NOT a
// chat/coding model. It takes a `state` (evidence) plus a schema of typed `questions`
// and returns scored decisions in a single non-autoregressive pass (0 output tokens).
//
// Usage:
//   node decision-decide.mjs --state "text to judge" --questions '{"q1":{...}}'
//   node decision-decide.mjs --state-file state.txt --questions-file questions.json
//   echo '{"q1":{...}}' | node decision-decide.mjs --state "text"
//
// Configurable (env, no secrets):
//   DECISION_ENDPOINT  default http://host.docker.internal:11434/v1/systemone
//   DECISION_MODEL     the decision model tag your server exposes (required)
//   DECISION_TIMEOUT_MS default 60000
//
// Exit codes (callers MUST treat non-zero as "no decision" — never as approval):
//   0  valid decision returned (stdout = raw JSON response)
//   2  usage / input error (bad arguments or unparseable questions)
//   3  service unavailable (network / timeout / non-200)
//   4  invalid response (missing/invalid `answers`) — do NOT act on it
//
// Question types (Ollama /v1/systemone): "noul" | "choice" | "score".
// Question object: { type, instructions, criteria }.
//   noul   : criteria {true,false} (optional)        -> answer .noul  (prob true)
//   choice : criteria {option: desc, ...} (2..26)    -> answer .choice + .probabilities + .confidence
//   score  : criteria [lvl0, lvl1, ...] (2..26)      -> answer .score + .legend + .probabilities + .confidence
// Up to 64 named questions. `state` may be a string, or JSON object/array for structured input.
// Optional top-level `images`: array of base64 PNG/JPEG/WebP (no URLs/data-URLs).

import { readFileSync } from 'node:fs';

const EP = process.env.DECISION_ENDPOINT || 'http://host.docker.internal:11434/v1/systemone';
const MODEL = process.env.DECISION_MODEL || '';
const TIMEOUT = Number(process.env.DECISION_TIMEOUT_MS || 60000);

function die(code, msg) { process.stderr.write(`decision-decide: ${msg}\n`); process.exit(code); }

function parseArgs(argv) {
  const out = { images: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) die(2, `missing value for ${a}`); return argv[++i]; };
    if (a === '--state') out.state = next();
    else if (a === '--state-file') out.state = readFileSync(next(), 'utf8');
    else if (a === '--questions') out.questions = next();
    else if (a === '--questions-file') out.questions = readFileSync(next(), 'utf8');
    else if (a === '--model') out.model = next();
    else if (a === '--endpoint') out.endpoint = next();
    else if (a === '--images') out.images = next();
    else if (a === '-h' || a === '--help') { process.stdout.write(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 40).join('\n') + '\n'); process.exit(0); }
    else die(2, `unknown argument: ${a}`);
  }
  return out;
}

async function readStdin() {
  if (process.stdin.isTTY) return null;
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const s = Buffer.concat(chunks).toString('utf8').trim();
  return s || null;
}

const args = parseArgs(process.argv.slice(2));

// questions from --questions[-file], else stdin
let questionsRaw = args.questions;
if (!questionsRaw) questionsRaw = await readStdin();
if (!questionsRaw) die(2, 'no questions provided (use --questions, --questions-file, or stdin)');

let questions;
try { questions = JSON.parse(questionsRaw); } catch (e) { die(2, `questions is not valid JSON: ${e.message}`); }
if (typeof questions !== 'object' || Array.isArray(questions) || questions === null)
  die(2, 'questions must be a JSON object of named questions');
const qNames = Object.keys(questions);
if (qNames.length < 1 || qNames.length > 64) die(2, `expected 1..64 questions, got ${qNames.length}`);
for (const n of qNames) {
  const q = questions[n];
  if (!q || typeof q !== 'object') die(2, `question "${n}" must be an object`);
  if (!['noul', 'choice', 'score'].includes(q.type))
    die(2, `question "${n}": type must be choice, noul, or score (got ${JSON.stringify(q.type)})`);
}

if (args.state === undefined) die(2, 'no state provided (use --state or --state-file)');

let state = args.state;
try { const p = JSON.parse(state); if (typeof p === 'object' && p !== null) state = p; } catch { /* keep as string */ }

const body = { model: args.model || MODEL, state, questions };
if (args.images) {
  try { body.images = JSON.parse(args.images); }
  catch { body.images = [args.images]; }
}

const endpoint = args.endpoint || EP;
const ctrl = new AbortController();
const t = setTimeout(() => ctrl.abort(), TIMEOUT);

let res;
try {
  res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: ctrl.signal,
  });
} catch (e) {
  clearTimeout(t);
  die(3, `service unavailable (${endpoint}): ${e.name === 'AbortError' ? 'timeout' : e.message}`);
}
clearTimeout(t);

const text = await res.text();
if (!res.ok) die(3, `HTTP ${res.status} from ${endpoint}: ${text.slice(0, 300)}`);

let json;
try { json = JSON.parse(text); } catch (e) { die(4, `response was not JSON: ${e.message}`); }
if (!json || typeof json.answers !== 'object' || json.answers === null)
  die(4, `response missing valid "answers": ${text.slice(0, 300)}`);

process.stdout.write(JSON.stringify(json) + '\n');
process.exit(0);
