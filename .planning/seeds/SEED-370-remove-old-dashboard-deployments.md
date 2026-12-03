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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/962-remove-interrupted-write-leftovers/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4d71e11d72389a42b2144183c885ee42ba7d6ce5cc9750ca2afbc2d86dde8b30","plan":"d34b754a6eaf29d28886f9334277e4bb155d3dc8527fc99b4d0e7fe68efe169e"}}
```

#### Goal

For a developer running the production dashboard, reclaim disk space used by
interrupted writes beside the machine-local landed CI history and CI follow-up
ledger. Clear the existing leftovers and keep later interruptions from piling
up, while a writer can still finish a replacement it started.

#### Starting evidence (2026-12-03)

- 14 `landed-ci-history.json.*.tmp` files and 6 `ci-follow-up.json.*.tmp`
  files, about 150 MB in total, written from 19 Nov to 1 Dec. They are
  partial writes: several stop at exact 8.5 MiB multiples.
- The atomic writes in `machineJsonStore.ts`, `fileReplacement.ts`, and
  `usageHistory.ts` name the temporary file with a random UUID. A write
  interrupted before its rename leaves the file behind, and nothing removes
  it later.
- A later read-only listing on 2026-12-03 still found the same counts of
  UUID-shaped files, now totaling about 297 MiB. Neither document had a write
  lock at the time of that listing.

#### Scope

- A production preview startup attempts cleanup of both ledgers in the
  dashboard home, even when there is no new CI data to write. A later startup
  or write to a ledger retries leftovers that could not be removed earlier.
- A candidate is a regular sibling file named
  `<full-ledger-filename>.<UUID>.tmp` by the atomic writer. Cleanup needs
  exclusive ownership of that ledger's existing write lock, since UUID
  filenames cannot tell whether there is still a writer or whether it has
  closed the file and is about to rename it. Cleanup defers a busy ledger and
  leaves its canonical file, preserved unreadable copies, and other entries
  alone.
- An enumeration or removal error leaves the preview able to serve and the
  next write able to finish. The cleanup diagnostic identifies the path and
  reason so a persistent failure is distinguishable from successful cleanup.
- Deployment retirement belongs to the sibling story. This increment's
  startup pass covers the two ledgers with observed accumulation. It makes
  no cleanup promise for the separate usage history and synchronous
  replacement paths.

#### Key examples

1. The canonical landed CI history and follow-up ledger are already present
   beside partial UUID temporaries and an unrelated `.tmp` file. The
   production preview starts and serves requests. Both ledgers' abandoned
   temporaries are gone, the canonical bytes are unchanged, and the unrelated
   file remains.
2. Another dashboard process has finished writing a temporary but still
   holds the ledger's lock before renaming. The preview starts and leaves
   that ledger's temporaries alone while reclaiming leftovers from the other
   ledger. The writer can complete the rename. A later pass with the lock
   removes any abandoned siblings.
3. One eligible file cannot be removed. Cleanup identifies the failure and
   still tries the other candidates. The dashboard serves, and a later
   startup or write removes the leftover once the error clears.
