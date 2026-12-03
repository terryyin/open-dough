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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/965-simplify-dashboard-backup/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ce2ea021a8733027f332c485e5af618f94ce190f6f339ae61ec86b92e43d5431","plan":"f2a2f34799b9a4c7cabee2cd0bd17a6129b29f11d45d5ab8092e6fd8565ed248"}}
```

**Goal:** Remove speculative behavior beyond SEED-361's scope from dashboard backup and restore, and replace its 43 slow backend cases with fewer non-overlapping cases that each run in about 200 ms or less.

**Scope:** Correct the delivered
[SEED-361 backup and restore](../done/SEED-361_back-up-and-restore-dashboard-data.json)
(`c4448f84f`..`bd2d335ac`) after Terry judged it overcomplicated. Keep the
seed's promises: consistent capture of durable dashboard records under their
writers' locks, a verified private archive published at the developer's
destination, **Back up now**, the daily backup with catch-up, seven retained
copies, and offline restore into a clean data directory. Remove behavior the
story never asked for. Replace the 43 backend cases with fewer cases that do not
overlap, each running in about 200 ms or less. Leave the System settings UI, its
mounted spec, and the loopback journey unchanged unless a removal requires a change.

**Plan:** [Simplify dashboard backup and its backend tests](../slice-plans/965-simplify-dashboard-backup/PLAN.md)
