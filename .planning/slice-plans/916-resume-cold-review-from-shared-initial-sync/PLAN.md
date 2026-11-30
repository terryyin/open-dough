# Resume cold Review from the shared initial sync

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#run-cold-initial-sync-on-shared-check)

**Identity:** SEED-430#run-cold-initial-sync-on-shared-check

**Status:** awaiting story refinement — not ready for slice-plan refinement or execution.

**Split from:** [Plan 911](https://github.com/terryyin/open-dough/blob/2d2d5612b15c56cc2a177e9c41741921e705adbc/.planning/slice-plans/911-resume-cold-review-from-shared-check/PLAN.md) (SEED-430#resume-cold-review-from-shared-check) after its delivered slice 8 on 2026-11-30, at the slice limit; it owns plan 911's former slices 9 and 10 and obligation G2. Recover the original identity from that plan's history after its cleanup.

## Goal and scope

See the story. Provisional input below is plan 911's mapped work; it resumes through story refinement and plan realignment.

## Current decisions

- **Resume from the Board confirmation.** Initial sync's `ready` revision is the confirmation the shared check records under `refs/open-dough/board/*`; Review keeps no second trunk tracking record (developer, 2026-11-30).
- **Cold means no Board confirmation.** A project whose Board has confirmed is not cold for Review. `e2e/review/story-review-offline.spec.ts` › "a cold Taken review retains its initial sync failure and opens the original diff after a keyboard retry" confirms the Board before origin goes away; rewrite it so origin is unreachable before any confirmation, or retire it in favour of backend proof when no browser journey can reach that state (developer, 2026-11-30).
- **Restore Git's refusal line.** `originTrunkConfirmation.ts` `transportOutcome` turns a Git exit 128 into `{ kind: "unavailable" }` and drops Git's error text, so since plan 911 slice 7 a Review open shows "origin's main could not be verified" for a refusal. Carry Git's first error line through the outcome so Review and initial sync show it; this needs the `refused`/`transportOutcome` module split (`originTrunkConfirmation.ts` at 248 lines) and touches the Board's consumers of `unavailable` (developer, 2026-11-30).

- **Fold the settle-at-close helper here (product advice at plan 911's wrap-up).** The in-flight promise set settled at close has five copies (`sharedVerifiedOriginTrunk.ts`, `doneMarks.ts`, `launchAdmission.ts`, `ownedAttempts.ts`, `reviewInitialSync.ts`); since this story rewrites `ReviewInitialSync`'s attempts and close, refinement decides whether one shared helper belongs in its slices.

## Decisive premises

Observed 2026-11-30 at `043fabdee` (plan 911); recheck against current trunk before execution.

| Premise and consuming operation | Result-bearing observation | Remainder |
| --- | --- | --- |
| E2E initial-sync journey runs green before edits (slices 9–10) | `npm run --silent test:e2e -- e2e/review/story-review-initial-sync.spec.ts` exit 0, 11 s. | None. |
| Initial sync resumes from Review's tracking ref, not the confirmation (slices 9–10) | `ReviewInitialSync.forReview` (`reviewInitialSync.ts`) compares `locallyReadableReviewTarget` (`verifiedRef` on `refs/remotes/origin/<ref>`) with its `ready` revision from `fetchInitialReviewTarget`; the shared check fetches only `+refs/heads/<ref>:refs/open-dough/board/<ref>` with `--refmap=` (`originTrunkConfirmation.ts`). | The change replaces this path, so slice 9's proof observes the new resume directly. |
| The E2E initial-sync spec bypasses the Board check (slices 9–10) | `e2e/review/story-review-initial-sync.spec.ts:40` holds with `{ reviewOnly: true }`, which lets the Board probe and fetch through (`dashboard/test-support/laterTrunkTransfers.ts`). | Slice 9 removes the option. |

## Ordered slices

Provisional, mapped from plan 911 at the resplit; realign after story refinement.

### 1. Show Git's refusal line through the shared check

Type: Behavior

Status: planned

Behavior: An origin refusal reaching a Review open or initial sync shows Git's first error line, as Review showed before plan 911 slice 7; other failures keep the shared check's wording. New at the resplit (developer decision).

Proof: To be planned at refinement: a refused held origin's Review notice and initial-sync failure carry Git's line; replay `e2e/review/story-review-offline.spec.ts`.

### 2. Run initial sync on the shared check (plan 911 slice 9)

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the shared check and stays alive while history progresses even after its initiating caller and a Board reader leave. Its `ready` revision is the recorded Board confirmation (`boardConfirmation` after a verified outcome). An idle or failed attempt shows failed, worded as the shared check words its timeout, with the existing retry, which starts a new shared check. The `ReviewInitialSync` owned fetch (`fetchInitialReviewTarget` and its `whileGitProgresses` wrapping) is removed.

Proof: At the real initial-sync endpoint, hold one initial transfer and observe the Board and initial sync share it (one origin call), the sync stays alive past its caller's and a Board reader's waits while progressing, an idle failure shows failed and a retry starts a new check, and `ready` names the confirmation. Rewrite `review-initial-sync.spec.ts` and `review-initial-sync-progress.spec.ts` for the shared check; update the `new ReviewInitialSync()` sites. `forReview` decides only whether initial sync is pending, against the confirmation; rewrite `story-review-initial-sync.spec.ts`'s exact-resume case (resumed open answers at the confirmation; stale resume asserted with a zero reuse window) and its failed-attempt case, whose forced failure (`open-dough-sync.json`) no longer exists once the owned fetch is gone. Trace the changed failure wording to its frontend consumers. Replay `authenticated-read-project-browse.spec.ts` unchanged.

Split from slice 9 before any edit (2026-11-30; `story-review-initial-sync.spec.ts`'s resume and failed-attempt cases moved into 9 on a second sizing, since they rest on the removed owned fetch): the attempt sized production changes across `reviewInitialSync.ts`, `reviewRepositoryStorage.ts`, `reviewRepository.ts`, `storyReview.ts`, `storyReviewConfirmedTrunk.ts` and `launchBoundary.ts`, ~490 lines of test rewrites and 13 E2E specs reached by `reviewOnly`, beyond one slice. Design carried from it: `ReviewInitialSync` takes the server's `ProjectRefresh`; an attempt asks the shared check with a fresh demand under the shutdown signal; its wait is a large finite value below 2^31−1 (Node's `setTimeout` fires at once above it).

### 3. Remove the initial-sync handoff and the Board-bypassing test hold (plan 911 slice 10)

Type: Behavior

Status: planned

Behavior: The resumed open goes through the shared check and may reuse its recent result, and the initial-sync handoff (`reuseVerifiedTrunk`, `covers`) is removed.

Proof: In `story-review-initial-sync.spec.ts`, a Done open after the handoff asks the shared check, observed by its origin calls against a reuse window (G2). Run `e2e/review/story-review-initial-sync.spec.ts` with the `reviewOnly` option removed from `holdLaterTrunkTransfers`, and replay every E2E spec using `holdLaterTrunkTransfers` (13 at refinement). Owns G2.


## Evidence from plan 911's slice 9 attempt

`slice-9-attempt.patch` (uncommitted attempt at plan 911 HEAD `10f8c3a0c`; backend green, `s9-proof-3` 745/746 with an unrelated Codex flake later owned by plan 910) implements initial sync on the shared check, removes `fetchInitialReviewTarget` and `GitTargetFetches.fetchOwned`, and rewrites the three backend initial-sync specs. It failed two E2E journeys (`s9-e2e-coord`): `story-review-initial-sync.spec.ts:65` expected `initial-sync-required` but the `reviewOnly` hold let the Board's check confirm; `story-review-offline.spec.ts:119` hit the two decisions above. Learning: a retry must ask for a fresh check, or it reuses the cached refused result.

## Story obligations

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 3 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "A Done open after the initial-sync handoff asks the shared check and may reuse a recent result."
Disposition: return

## Proof and local gate

Per plan 911: focused proof composed as `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- <specs>` (E2E through `npm run --silent test:e2e -- <spec>`), with `NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` unset under `caffeinate -s -i`; run the full dashboard backend group and every E2E spec using `holdLaterTrunkTransfers` before landing. Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md) for every failing or flaky test.
