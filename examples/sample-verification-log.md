# Example — Verification Log

What a recorded verification looks like when it is *evidence*, rather than the word "verified."

A completion message is a claim. This is the artifact that turns a claim into something checkable.

---

## Per-item verification record

```json
{
  "item": "Finding #1 — <redacted description>",
  "source": "https://<source-url>",
  "verification": [
    {
      "method": "GET with browser user-agent",
      "statusCode": 200,
      "userAgent": "Mozilla/5.0 ... Chrome/...",
      "keywordsChecked": ["<term1>", "<term2>", "<term3>"],
      "keywordsFound": ["<term1>", "<term3>"],
      "onPageDate": "YYYY-MM-DD",
      "freshnessWindowDays": 3,
      "withinWindow": true
    }
  ],
  "gateChecks": {
    "identityVerified": true,
    "specMatchVerified": true,
    "stillAvailable": false
  }
}
```

## Why each field exists

| Field | Prevents |
|---|---|
| `method` | HEAD-only calls being reported as verification |
| `statusCode` | Claiming a source that does not resolve |
| `keywordsChecked` / `keywordsFound` | A page loading being mistaken for a page supporting the claim |
| `onPageDate` | Search-snippet dates being mistaken for page dates |
| `withinWindow` | Stale material being presented as current |
| `identityVerified` | Two similar items being conflated |
| `specMatchVerified` | Recommending the wrong variant |
| `stillAvailable` | Recommending something no longer sold |

## The rule this enforces

**Status-only verification is not verification.** A 200 means the page exists. It does not mean the
page says what you claim it says.

The second half of that rule matters too: a 403 from a datacenter IP is usually bot-blocking, not a
dead link. The right response is to retry with a browser user-agent or through an authenticated
browser session — not to record the source as broken.

## What goes wrong without this

Two documented failure modes from this system:

1. **Sources accepted at 200, content never checked.** The cited page did not contain the claim.
   Findings shipped with evidence that did not support them.
2. **Snippet dates accepted as page dates.** Five "current" items were, in fact, between six months
   and four years old.

Both failures were invisible to a status-code check. Both were caught by reading the page.
