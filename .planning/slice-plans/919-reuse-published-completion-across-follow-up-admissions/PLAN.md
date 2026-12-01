# Admit file follow-ups under load without rereading the published completion

**Identity:** SEED-413#reuse-published-completion-across-follow-up-admissions

**Source:** [Admit file follow-ups under load without rereading the published completion](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#reuse-published-completion-across-follow-up-admissions)

## Goal and scope

Successive named reads of one Done story's published completion at one
synced origin revision answer from the comparison the server already keeps
(`storyReviewCompletionMemo.ts`), including before any Board confirmation,
when the target comes from the last Review sync. A sync that moves origin
derives afresh. The follow-up file-admission refusal case then passes under
load as it does in CI.

Excluded: the shared fixture cost in `backend-tests/support/doneStoryStart.ts`
and its per-launch `synced()`. If reuse alone misses the load target, record
that as a learning and stop for a decision; do not widen scope.

## Execution context

Story Branch Mode in the owned `admit-file-follow-ups-under-load-without-rereadi`
worktree on `codex/admit-file-follow-ups-under-load-without-rereadi`. The
published Take and starting candidate on that branch are `59a565387854`.
Integration targets `origin/main`. The Codex observer uses workflow `ci.yml`
on the execution branch and coordinator `yumi-f9ccc122`, directory
`/tmp/dough-ci-501/watch-ZjbZGU`, cell `g191:11`, PID 73350.

## Current findings

- Before a Board confirmation, `lastConfirmedTrunk` answers through
  `trunkIn(...).lastSync`, whose target is `fetchedTarget(source, repository)`
  with `published: "origin/<ref>"`
  ([`storyPublishedEndpoints.ts`](../../../dashboard/server/storyPublishedEndpoints.ts)).
  `rememberedCompletion` keeps only full object IDs, so it calls `derive()`
  on every such read.
- Only `committedBoardConfirmation` records a confirmation; the Review sync
  (`syncedReviewRepository`) does not, so the follow-up fixture runs every
  named read through the last-sync path.

## Current decisions

- **Name the synced commit.** The last-sync target resolves `origin/<ref>`
  to its full commit ID (`rev-parse --verify <ref>^{commit}` in the Review
  repository) so the existing memo keys it. No new cache, key or lifetime.
  When it cannot resolve (no repository or no synced ref yet), the target
  keeps `origin/<ref>` so the downstream read reports the failed sync exactly
  as today; published sessions (`openedPublishedSessionSource`) share this
  last-sync target.
  The open path that also answers from the last sync
  (`chosenTrunk` when the sync deadline covers the source) gets the same
  target; that is intended.
- **File size.** [`storyReviewConfirmedTrunk.ts`](../../../dashboard/server/storyReviewConfirmedTrunk.ts)
  is at 249 lines: place the resolution beside `fetchedTarget` (or a small
  owner of the synced target) rather than growing that file.
- Tests follow the [Vitest boundary](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  backend cases on real Git fixtures, reuse observed through Git trace2 as
  [`story-review-completed-file-reuse.spec.ts`](../../../dashboard/backend-tests/review/story-review-completed-file-reuse.spec.ts)
  already does (done-record `show` reads per derivation).

## Decisive premises

Observed on 1 December 2026 in this workspace at `2202422b1` with Node
24.21.0, through `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR npm run --silent test:dashboard:backend -- launches/agent-launch-follow-up-file-admission.spec.ts`,
with a temporary counter in `rememberedCompletion` (reverted).

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: the follow-up spec's named reads bypass the memo today. | Base: 5 bypasses (`published` = `origin/main`), 0 kept derivations, 3/3 passed. |
| Slice 1: resolving the last-sync target makes them reuse one derivation. | Scratch of the decision above: 1 derivation, 0 bypasses, 3/3 passed. |
| Slice 1: reuse shortens the refusal case. | Interleaved `:33` timings, base vs scratch, load 7.8–11.1: 1776/1483, 4379/1316, 2597/1130 ms. |
| Slice 1: consumers keep passing with the resolved target. | `npm run --silent test:dashboard:backend -- review/ launches/` with the scratch (no fallback), load ≈15: 824 passed, 5 failed. Rerun of the 4 failing files at load ≈17: scratch 1 failed, base 39/39. The remaining failure is real: `published-session-review-request.spec.ts:195` (never synced, origin unreachable) got `spawn git ENOENT` from `rev-parse` in a repository that does not exist yet, through `openedPublishedSessionSource`, instead of the named failed sync. The other four (`story-review-taken-shared-boundaries:114`, `story-review-offline-sync:156`, `story-review-completed-merge-gaps:74` ×2) hit the 5 s timeout at load ≈15 and passed at both revisions on the rerun. |
| Slice 1: the unresolved fallback keeps the never-synced answer. | Scratch with fallback to `origin/<ref>` on a failed `rev-parse`, load ≈16: `published-session-review-request`, `story-review-offline-sync`, `story-review-completed-file-reuse` and `agent-launch-follow-up-file-admission` specs 33/33 passed (`:33` in 1743 ms); reverted. |

Unverified remainder: the 3/3 pass at load ≥ 20 is slice 1's acceptance
observation, not a premise; it needs a recorded natural or synthetic load.

## Ordered slices

### 1. Named reads at one synced revision reuse the derived completion

Type: Behavior
Status: done
Estimate: 15 active minutes

Pre-condition: a Done story's completion is synced into the Review
repository with no Board confirmation. Trigger: Start admits a file
follow-up, refuses three requests naming a file, line or side outside the
completion, then accepts the valid file; origin then advances and the
repository syncs again before another admission. Result: the comparison is
derived once for the first four requests with the same refusals and
acceptance as today, and derived again after the moved sync; reads after a
recorded Board confirmation behave as now.

Proof:

- A new backend case (beside the existing reuse case, or in the follow-up
  file-admission spec through `aDoneStoryStart`) counting done-record reads
  with `GIT_TRACE2_EVENT`: one across successive admissions, two after origin
  advances and resyncs. It fails on base (one derivation per request).
- `agent-launch-follow-up-file-admission.spec.ts` refusal case passes 3 of 3
  at a recorded 1-minute load of 20 or more, default timeout; record the
  load source (natural or `yes` processes, stopped afterwards).
- Break check: a scratch change in follow-up line admission accepting a line
  outside the comparison fails the refusal case; revert.
- Consumers: `storyReviewResultRead`, `storyReviewAdmission`, published
  sessions and follow-up admission specs in `review/` and `launches/` stay
  green, including `published-session-review-request.spec.ts:195`, which
  discriminates the unresolved fallback.

Observed on 1 December 2026 in the execution checkout:

- The new Vitest case counts one done-record read across the initial named
  comparison and successive Start admissions, and two after publishing to
  origin and starting again. The same test against the Take's product bytes
  reports `expected 2 to be 1` immediately after the first Start.
- The original refusal case passed in 2555, 2438 and 2357 ms at sampled
  one-minute starting loads of 20.41, 28.37 and 33.55. The Mac was on AC.
  Twenty-one `yes` processes at nice +19 supplied synthetic load and were
  reaped after the batch. A scratch edit allowing line 9,999 failed when the
  request reached the receiving host. The edit was restored.
- The full `review/ launches/` gate passed 836 tests in 216 files, including
  the known load-sensitive cases. The run used `--workers 1` to reduce
  contention after an earlier two-worker focused run timed out alongside
  other local work. The independent refactor passes the existing Review
  repository path and extends request cancellation to the local session
  pin read. The same Git ref query preserves the full gate and load evidence.
  Six focused files passed 36 tests covering the affected boundaries, and
  dashboard typecheck passed after the refactor.
- The consumer trace covers typed Start admission, Done Review open and
  named file and result reads, published landing, and published session
  reads. The CI checkout still uses its own fetched target, and Taken
  Review supplies a separate trunk choice. The command records and trace
  reports are under `git rev-parse --git-path open-dough/evidence`.

## Known failures met during planning

The planning consumer run above (`review/ launches/`, load ≈15, 1 December
2026) timed out at 5 s in `story-review-taken-shared-boundaries.spec.ts:114`,
`story-review-offline-sync.spec.ts:156` and `story-review-completed-merge-gaps.spec.ts:74`
(both cases). All passed at base and scratch on an isolated rerun at load
≈17, so they are load-sensitive and do not depend on this change. Under the
failure policy they are defects, not exemptions: any that recurs in this
plan's local gate is repaired by the executing agent; a repair that
outgrows this story is split into its own story rather than skipped.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into any delegation or repair. Apply the selected MakeMe
convention before test edits. A delegated focused command starts with
`npm run --silent lint -- --authored &&`. Keep default test timeouts. Run
long commands on a fully awake Mac on AC under `caffeinate -s -i` per
[AGENTS.md](../../../AGENTS.md).

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:backend -- review/ launches/
```

The `review/` and `launches/` folders are the local gate because the changed
target reaches every named and last-sync Review read they exercise. Run
`npm run typecheck:dashboard`, re-run the consumer trace for changed symbols,
and apply post-change refactoring before publication. Hosted CI runs the full
groups.

| Promise | Owner | Observable proof |
| --- | --- | --- |
| Successive admissions at one synced revision reuse the comparison | 1 | Trace2 done-record count stays at one |
| A moved origin derives afresh | 1 | Count rises after advance and resync |
| Refusal case passes under load | 1 | 3/3 at recorded load ≥ 20 |
| Refusal still discriminates | 1 | Scratch break check fails the case |
| Consumers unchanged | 1 | `review/` and `launches/` green |

## Concern review

Refinement not needed: one slice, one proof loop. No remaining
slice-specific concern identified in this review.

## Execution complete

Product advice: No change. The typed Start coverage and controlled load trials
settle the selected performance risk. The remaining backend Vitest migration
and conditions for load-sensitive proof already have backlog entries.
