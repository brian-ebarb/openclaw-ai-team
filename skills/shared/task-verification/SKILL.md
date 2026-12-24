---
name: task-verification
description: Trust-but-verify protocol after any delegated task — confirm file/API/external deliverables actually exist and are sane before reporting success. Use when a department head reports completion.
---

# Self-Improvement: Task Verification Protocol

## When to Use
After ANY delegated task completes, verify the deliverable actually exists where it should.

## The Rule
**"Trust but verify."** A completion message ≠ success. The file might not exist, the API might have failed, the data might be wrong.

## Verification Checklist

### 1. File-based deliverables
- [ ] Check the file exists at the claimed path
- [ ] Check file size > 0
- [ ] Spot-check content for sanity (not empty, not corrupted)

### 2. API-based deliverables (relay, webhooks, POSTs)
- [ ] Query the API to confirm data was received
- [ ] Check count increased
- [ ] Verify at least one item from the batch exists

### 3. External actions (posts, uploads, messages)
- [ ] Check the external system directly
- [ ] Look for the posted content
- [ ] Verify public URL works if applicable

## Failure Response
If verification fails:
1. **DO NOT report success to the owner**
2. Re-delegate with specific error: "File missing at X" or "API returned empty"
3. If agent fails twice, escalate to the owner

## Example: Research Briefing
After Rita says "posted to the findings queue":
```
curl http://host.docker.internal:3001/api/findings | jq '.count'
# Should be > previous count
curl http://host.docker.internal:3001/api/findings | jq '.items[0]'
# Should match expected content
```

## Example: Generated Assets
After Michael says "posts ready":
```
ls -la APPROVAL_QUEUE/social-posts-*.md
# Should exist, size > 0
cat APPROVAL_QUEUE/social-posts-*.md | head -20
# Should contain actual post content
```

## Anti-Patterns
- ❌ "Rita said it's done → report success"
- ❌ "File path looks right → assume it exists"
- ❌ "API returned 200 → assume data stored"
- ✅ "I checked. Here's the proof."

## Application
Apply this to EVERY delegated task before updating STATUS or reporting to the owner.
