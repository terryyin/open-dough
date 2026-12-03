---
id: SEED-461
status: active
scope: one story
---

# SEED-461 — Simplify dashboard backup and its backend tests

<a id="ad-hoc-work"></a>

### Simplify dashboard backup and its backend tests

**Identity:** SEED-461#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

**Goal:** Remove speculative behavior beyond SEED-361's scope from dashboard backup and restore, and replace its 43 slow backend cases with fewer non-overlapping cases that each run in about 200 ms or less.
