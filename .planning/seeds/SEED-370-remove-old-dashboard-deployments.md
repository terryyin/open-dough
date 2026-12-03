---
id: SEED-370
status: active
planted: 2026-11-15
planted_during: Terry cleaned up 2.5 GB of unused production dashboard deployments by hand
trigger_when: selected from the product backlog
scope: story
---

# SEED-370 — Remove leftover temporary files beside dashboard data

<a id="remove-interrupted-write-leftovers"></a>

### Remove leftover temporary files beside dashboard data

**Identity:** SEED-370#remove-interrupted-write-leftovers
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

For a developer running the production dashboard, stop half-written
`<document>.<id>.tmp` files from piling up beside the machine documents in
`~/.open-dough/dashboard`, and remove the ones already there.

#### Starting evidence (2026-12-03)

- 14 `landed-ci-history.json.*.tmp` files and 6 `ci-follow-up.json.*.tmp`
  files, about 150 MB in total, written from 19 Nov to 1 Dec. They are
  partial writes: several stop at exact 8.5 MiB multiples.
- The atomic writes in `machineJsonStore.ts`, `fileReplacement.ts`, and
  `usageHistory.ts` name the temporary file with a random UUID. A write
  interrupted before its rename leaves the file behind, and nothing removes
  it later.
