---
id: SEED-370
status: active
planted: 2026-11-15
planted_during: Terry cleaned up 2.5 GB of unused production dashboard deployments by hand
trigger_when: selected from the product backlog
scope: story
---

# SEED-370 — Remove old dashboard deployments automatically

<a id="remove-old-dashboard-deployments-automatically"></a>

### Remove old dashboard deployments automatically

**Identity:** SEED-370#remove-old-dashboard-deployments-automatically
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/960-remove-old-dashboard-deployments-automatically/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6a61d990ac289bc5729d87051d4022c2cb18f1746a0153d53ae2e0bc4aaff3bd","plan":"eda0a2e5a0b4f054f16fd179cc31680364d7aee9b921145094e0acb9c6f9cca7"}}
```

#### Goal

For a developer running the production dashboard, keep
`~/.open-dough/dashboard/deployments` from growing without bound: every
deployment no running process uses is removed automatically, and no
deployment a running process still uses is removed. Each deployment is about
500 MB after `npm ci`.

#### Starting evidence (2026-12-03)

- `scripts/watch-dashboard.mjs` already removes the superseded deployment
  after each successful switch, and its own staged and candidate directories
  when it stops normally. Nothing else removes deployments.
- What still accumulates: directories an earlier watcher left behind (it
  stopped without its cleanup, or staging was interrupted; two partial ones
  from 5 and 9 Nov hold 13–16 MB each), and 46 directories of about 50 KB
  that a removal left behind. Each holds only node-pty's
  `prebuilds/darwin-arm64/spawn-helper`. A copy of that file in a scratch
  directory was removed without error by `fs.rm`. Why the removal in place left
  it is unobserved.
- The current removal deletes deployments still in use. On 2026-12-03 the
  Cursor runner (`runnerMain.ts`, started 30 Nov) ran from the removed
  deployment `9f71f54b66fc-…`, and a `github-request-owner.mjs` process ran
  from the removed `b0b56407f6d1-…`.

#### Scope

- **In use:** a deployment is in use while a live process's executable,
  arguments, or working directory lie inside it, or while the watcher is
  staging it or serving it. A process that outlives its deployment cannot
  load files it has not loaded yet, so the deployment must stay.
- **Old:** every deployment that is not in use. Recently replaced deployments
  are not kept: nothing reuses them.
- **When:** one removal pass covers every deployment. It replaces the
  watcher's existing single-directory removals and runs when the watcher has
  started serving, after each successful switch, and when the watcher stops.
  A deployment skipped because it is in use is removed by a later pass once
  nothing uses it.
- **Failure:** a deployment that cannot be removed gets one watcher log line
  naming its directory and the reason. The dashboard keeps serving, and the
  next pass tries again.
- **Restriction:** the pass only removes entries named like a deployment
  (`<12 hex>-<suffix>` directories), so unrelated files under the folder stay.
- **Continuity:** while the pass removes eligible old deployments, an open
  browser revision stream stays connected and the running dashboard keeps
  serving requests.
- **Excluded:** leftover temporary files beside machine documents come from
  interrupted writes, not from deployments. They have their own story,
  [Remove leftover temporary files beside dashboard data](#remove-interrupted-write-leftovers).

#### Key examples

1. The watcher switches from deployment A to B, and no process runs from A →
   A is removed after the switch.
2. The Cursor runner started from A and still runs when the watcher switches
   to B → A stays. After the runner ends, the next pass removes A.
3. The watcher starts and finds a partial deployment and several ~50 KB
   leftovers from earlier runs, none in use → once the new deployment is
   serving, they are removed, and the new deployment stays.
4. One leftover cannot be removed → the watcher log names the directory and
   the reason, the dashboard keeps serving, and the next pass tries again.
5. A browser has the dashboard open while the pass removes old deployments →
   its revision stream stays connected, and requests keep being answered.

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
