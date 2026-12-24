# Example — Daily Research Briefing (redacted)

A representative research deliverable. Redacted: source URLs are placeholders, and one item has
been condensed for length.

The point of including it is the **shape**, not the content: every item carries its own evidence,
its own date, and its own confidence. Nothing is asserted without a source.

---

## Briefing — YYYY-MM-DD · 05:00 CT

**Method:** NORMAL (live page verification via browser relay)
**Sources attempted:** 14 · **Verified:** 11 · **Unreachable:** 3 (listed at the end)
**Items:** 8 total — 3 current, 3 monitoring, 2 discarded

---

### 1 · [Current] <headline>

**Why it matters:** <one sentence — the commercial or operational implication>

**Evidence**
| Field | Value |
|---|---|
| Source | `https://<source-url>` |
| Retrieved | YYYY-MM-DD HH:MM CT |
| Verification | GET + browser UA · 200 · keywords `["<term>","<term>"]` both present |
| On-page date | YYYY-MM-DD (0 days old) |
| Within window | ✅ |

**Assessment:** <what this means. What is confirmed vs. inferred.>

---

### 2 · [Current] <headline>

**Why it matters:** <implication>

**Evidence**
| Field | Value |
|---|---|
| Source | `https://<source-url>` |
| Retrieved | YYYY-MM-DD HH:MM CT |
| Verification | GET + browser UA · 200 · keywords present |
| On-page date | YYYY-MM-DD (1 day old) |
| Within window | ✅ |

**Assessment:** <...>

---

### 3 · [Monitoring] <headline>

**Why it matters:** <implication>

**Evidence**
| Field | Value |
|---|---|
| Source | `https://<source-url>` |
| Retrieved | YYYY-MM-DD HH:MM CT |
| Verification | GET + browser UA · 200 · keywords present |
| On-page date | YYYY-MM-DD (14 days old) |
| Within window | ❌ — outside 3-day window |

**Assessment:** Real and relevant, but not current. Held for monitoring rather than reported as
news. **This is the distinction that stops stale items from being presented as fresh.**

---

### Discarded

| Item | Reason |
|---|---|
| <item> | On-page date was YYYY (4 years old) — search snippet suggested it was current |
| <item> | Page returned 200 but contained none of the claimed keywords |

The second row is the important one: **a 200 is not evidence.** The page loaded; it did not say
what it was claimed to say.

---

### Unreachable sources

| Source | Status | Interpretation |
|---|---|---|
| `<host>` | 403 on GET with browser UA | Bot-blocked, not dead. Requires an authenticated session to verify. |
| `<host>` | Timeout ×3 | Genuinely unavailable at retrieval time. |
| `<host>` | 202 | Anti-bot challenge page. Not the article. |

Reporting these is not a failure of the briefing — it is the briefing being honest about what it
could and could not confirm.

---

## What makes this a good deliverable

| Property | Why it matters |
|---|---|
| Per-item evidence | The reviewer can check any claim without re-running the research |
| On-page dates | Snippet dates are unreliable and were documented as such after a real failure |
| Explicit discard log | Shows work that was rejected, which is how you know the bar was applied |
| Confidence labels | Separates "confirmed" from "plausible," so nothing overstates itself |
| Unreachable list | Turns silent gaps into visible ones |

## What would make it a bad deliverable

- A list of links with a one-line summary and no verification record
- "All sources verified HTTP 200" as the only evidence statement
- Five items when only three were substantiated, with the bar quietly lowered to reach five
- No mention of the sources that could not be reached

That last one is the most common and the most damaging: a report that looks complete because it
omits its own gaps.
