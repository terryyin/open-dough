# Resume cold Review from the shared initial sync

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#run-cold-initial-sync-on-shared-check)

**Identity:** SEED-430#run-cold-initial-sync-on-shared-check

**Split from:** [Plan 911](https://github.com/terryyin/open-dough/blob/2d2d5612b15c56cc2a177e9c41741921e705adbc/.planning/slice-plans/911-resume-cold-review-from-shared-check/PLAN.md) (SEED-430#resume-cold-review-from-shared-check) after its delivered slice 8 on 2026-11-30, at the slice limit; it owns plan 911's former slices 9 and 10 and obligation G2.

## Execution context

Story Branch Mode in `.worktrees/resume-cold-review-from-the-shared-initial-sync` on `codex/resume-cold-review-from-the-shared-initial-sync`, with `origin/main` as integration target. Kirara-chan continues the Take accepted at `a675ec9aa15e407dc206d3f72981d962a29b7b66`, based on `bc71b820e33f17c899c09d4019587e5009fd8ba0`.

The checkout passed the locked install and authored lint on Node 24.21.0. GitHub Actions `ci.yml` observes the execution branch through Codex coordinator `e58a6ad4-87a3-45a2-b2a9-13ca8a9f08fa` at `/tmp/dough-ci-501/watch-f1N993`, stream cell `g179:7`, shell session `48717`, PID `88376`.

## Goal and scope

See the story: cold Review's initial sync starts or joins the shared origin check and resumes from the Board confirmation it records, with one transfer reaching origin; an idle or failed transfer shows failed with the existing retry; a Done open after the handoff asks the shared check; a Git-reported origin failure shows Git's first error line in Review and initial sync.

Excluded: one shared settle-at-close helper across the five modules that keep in-flight work (story scope limit); the Board's presentation of an unavailable check.

Architecture: [North Star — share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads), which this story's Cold Review link names as remaining inventory; [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md) and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md) as the seed applies them.

## Current decisions

- **Resume from the Board confirmation.** Initial sync's `ready` revision is the confirmation the shared check records under `refs/open-dough/board/*`; Review keeps no second trunk tracking record (developer, 2026-11-30).
- **Cold means no Board confirmation.** A project whose Board has confirmed is not cold for Review (developer, 2026-11-30).
- **The cold browser journeys retire to backend proof.** The developer's rule (2026-11-30): a cold failed-initial-sync browser journey makes origin unreachable before any confirmation, or retires in favour of backend proof when no such journey exists. None exists: Review opens only from a Board card (it has no URL route; `dashboard/src/dashboardRoute.ts` routes only `stories`, `roster` and `settings`), and a Board without a confirmation shows no snapshot (`e2e/observation/project-read-recovery.spec.ts` › "selecting Pygardon while its origin is unavailable shows a recoverable failure and no snapshot"). So `e2e/review/story-review-offline.spec.ts` › "a cold Taken review retains its initial sync failure…" and `e2e/review/story-review-initial-sync.spec.ts` (its one case opens cold Review after the Board confirmed) are removed in slice 2, with their promises proved at the real initial-sync and Review endpoints. The `reviewOnly` option of `holdLaterTrunkTransfers`, used only by that spec, goes with it.
- **Restore Git's refusal line.** `originTrunkConfirmation.ts` `transportOutcome` turns a Git exit 128 into `{ kind: "unavailable" }` and drops Git's text, which `storyReviewConfirmedTrunk.ts` `checked` words as `unverified(source)`. Carry Git's failure through the outcome so Review words it with `refusalLine`; an idle or deadline stop keeps `originDidNotAnswer`. This needs the `refused`/`transportOutcome` split out of `originTrunkConfirmation.ts` (248 lines) and touches the Board's consumers of `unavailable`, whose presentation stays (developer, 2026-11-30).
- **Settle-at-close helper excluded.** The five copies stay; post-change refactoring of slice 2 may fold `ReviewInitialSync`'s new form into a neighbour's only where it removes duplication the rewrite creates.
- **Reuse the slice 9 attempt.** `slice-9-attempt.patch` applies cleanly at `5acae7990` and its backend proof passes there. Slice 2 builds on it and shares the server's `ProjectRefresh`. An initial start can join the Board's running check. Explicit retry demands a fresh check to bypass a cached refusal. Both wait under the shutdown signal with a finite timer within Node's supported range.

## Decisive premises

Observed 2026-12-01 at `5acae7990` in this workspace (`npm ci` at `.node-version` 24.21.0), with `NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` unset; scratch edits reverted.

| Premise and consuming operation | Result-bearing observation | Remainder |
| --- | --- | --- |
| The two affected E2E journeys run green before edits (slices 1–2) | `npm run --silent test:e2e -- e2e/review/story-review-initial-sync.spec.ts e2e/review/story-review-offline.spec.ts` exit 0, ~40 s. | None. |
| A warm Review open on a refusing origin shows "origin's main could not be verified" instead of Git's line, and the offline journey can discriminate it (slice 1) | Scratch: `notSynced` in `story-review-offline.spec.ts` tightened to `origin could not be synced \(fatal: .+\)`, then `npx playwright test -c e2e/playwright.config.ts e2e/review/story-review-offline.spec.ts -g "synced Taken review stays readable"` exit 1, received "Review not refreshed: origin could not be synced (origin's main could not be verified)…". | None. |
| Slice 9 attempt still applies and its backend proof passes at current trunk (slice 2) | Scratch `git apply slice-9-attempt.patch`, then `npm run --silent test:dashboard:backend -- backend-tests/review/review-initial-sync.spec.ts backend-tests/review/review-initial-sync-progress.spec.ts backend-tests/review/story-review-initial-sync.spec.ts backend-tests/review/review-initial-sync-admission.spec.ts backend-tests/launches/agent-launch-codex-lifetime.spec.ts backend-tests/sessions/final-report-admission.spec.ts` exit 0, 15/15. | None. |
| With the attempt applied, only the two cold browser journeys fail, and holding the Board's check too does not make them cold (slice 2) | Scratch: attempt plus `reviewOnly` removed, the two specs above: offline:119 received the warm notice "Review not refreshed … (origin's main could not be verified)…" (the Board had confirmed); initial-sync:64 timed out waiting for the Review answer under the held check. Retained plan 911 `s9-e2e-coord` (at `10f8c3a0c`) failed only these two among the `holdLaterTrunkTransfers` specs. | The other 10 `holdLaterTrunkTransfers` specs replay in slice 2's proof. |

## Ordered slices

### 1. Show Git's refusal line through the shared check

Type: Behavior

Status: done

Behavior: Given a Review synced earlier, when origin becomes unreachable (Git exit 128) and the Review is reopened, its notice shows Git's first error line (for example "fatal: '…' does not appear to be a git repository") rather than "origin's main could not be verified"; an idle or deadline stop keeps the shared check's wording; the Board's presentation of the failed check is unchanged.

Proof: In `e2e/review/story-review-offline.spec.ts` › "a synced Taken review stays readable while origin is unreachable…", tighten `notSynced` to require Git's `fatal:` line (observed failing before the change). Backend: in `dashboard/backend-tests/review/verified-origin-trunk.spec.ts`, an exit-128 check carries Git's failure in its outcome. Replay the Board's consumers of `unavailable` found by tracing it from `transportOutcome`.

Accepted 2026-12-01. The warm browser reopen and refresh showed Git's first error, and recovery cleared the notice. The related browser replay selected 26 cases. The initial backend replay passed 101 Vitest cases and 13 backend Playwright cases. The post-probe fetch refusal reproduced the trailing diagnostic and then passed with the first one in a 32-case focused replay. The Board projection, timeout wording, legacy last-line diagnostic, and required-branch isolation passed their replay. The `s1-*` run records, implementation reports, and consumer trace are in the checkout's Git evidence directory.

Published on the execution branch at `5c0ba79691628b151ba25eac31acc9abfbec8b5f`. [CI attempt 1](https://github.com/terryyin/open-dough/actions/runs/46536421119/attempts/1) rejected the parameter property in native Node. The repair uses an explicit field and assignment. Native import, backend shard 3 (599 cases), the five Review diagnostic cases, nine Distribution checks, and the Usage browser journeys passed. The same run exposed the automatic-start notification assertion's five-second budget against a five-second scan interval. The repaired assertion allows twelve seconds for the existing exact count. Its full journey passed. `ci-repair-46536421119-*` contains the commands and observations. The repair reuses the reviewed Git failure representation and the test's existing notifier observer, with no remaining refactor candidate.

### 2. Run initial sync on the shared check

Type: Behavior

Status: done

Behavior: A cold Review's initial sync starts or joins the shared check and stays alive while history progresses after its initiating caller and a Board reader leave; its `ready` revision is the recorded Board confirmation; an idle or refused attempt shows failed (a refusal in Git's line from slice 1), and Retry starts a fresh shared check. `ReviewInitialSync`'s owned fetch (`fetchInitialReviewTarget`, `GitTargetFetches.fetchOwned`) is removed.

Proof: Start from `slice-9-attempt.patch`: `review-initial-sync.spec.ts` (joins the Board's check, one origin call, stays running past its callers and a Board reader), `review-initial-sync-progress.spec.ts` (idle failure, retry starts a new check, shutdown ends the transport), `story-review-initial-sync.spec.ts` (resumed open answers at the confirmation; stale resume with a zero reuse window; refused attempt stays failed until an explicit retry), with the `new ReviewInitialSync()` sites updated. Remove the two cold browser journeys and the `reviewOnly` option under Current decisions. Trace the changed failure wording to its frontend consumers. Replay `authenticated-read-project-browse.spec.ts` and every E2E spec using `holdLaterTrunkTransfers`.

Accepted 2026-12-01. The held Git transfer reached origin once after its probe, kept running through caller departure, and published the Board confirmation with no Review tracking ref. Four mounted HTTP cases verified cold admission, exact confirmation, stale refusal, explicit retry, and independent Board recovery. Progress and shutdown passed at the owned transport boundary. Backend replays passed 109 and 46 cases, and the direct and indirect held-transfer browser consumers and warm Review passed all 39 cases. The independent refactor reused the same failure representation in Taken Review and simplified the remaining Git fetch queue, with 24 focused cases passing. The `s2-*` records and consumer trace are in the checkout's Git evidence directory. The repaired slice 1 prefix was accepted at `c7a3c34c24e670861b8ad41b98e6a37e84ce511c` on the execution branch.

Published at `c24617b45f29c5dc8d722c0af994a210ed2a1c04`. [CI attempt 1](https://github.com/terryyin/open-dough/actions/runs/46540986695/attempts/1) reproduced five combined-session failures once the fixture's November 1 record expired at the December 1 UTC cutoff. The execution branch incorporated the already-landed SEED-418 correction by merging trunk `91a6a7d4858169fb95964cf04a833de6ca33443b`. All thirteen combined-session, history-order, and file-read cases passed on the merge. `ci-repair-46540986695-merged.log.run.json` records the replay. The merge was accepted at `768ea507374a94ab9905973f84d2f2740027d498` on the same execution branch.

### 3. Ask the shared check from a Done open after the initial-sync handoff

Type: Behavior

Status: done

Behavior: Given initial sync is ready, a Done open goes through the shared check and may answer from its recent result; the handoff (`reviewRepository.ts` `reuseVerifiedTrunk`, `covers`) is removed.

Proof: In `dashboard/backend-tests/review/story-review-initial-sync.spec.ts`, a mounted Done open after the handoff asks the shared check. Its recent result serves the first resume at two upload-pack calls, and a zero reuse window causes a third call. The test-only baseline at `c24617b45` already passed because `chosenTrunk` asks the shared check before reading `covers` on its fallback path. Retain the same observation after removing the obsolete fallback state and replay the backend Review group. Owns G2.

Accepted 2026-12-01. The same ready revision opened the published Done completion both within and after the reuse window. The recent result added no origin call, and disabling reuse added one probe. The complete Review backend replay passed all 347 cases with one worker and the default test timeout, after the trunk fixture repair. The `s3-*` run records, consumer trace, and case observations are in the checkout's Git evidence directory.

## Execution complete

Product advice: no change. The delivered Review and Board reads share one refresh and the recorded confirmation under ADR 0008. Preserve the remaining CI reader work in the existing North Star topic.

## Concern evidence

Refinement not needed: the three slices each own one outcome and proof loop; the earlier oversize of slice 2 came from rewriting cold browser journeys that no browser can reach, now retired under the developer's rule, and its production and backend change exists as a passing attempt. No remaining slice-specific concern identified in this review.

## Story obligations

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 3 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "A Done open after the initial-sync handoff asks the shared check and may reuse a recent result."
Disposition: proved by slice 3: `dashboard/backend-tests/review/story-review-initial-sync.spec.ts` › "a Done open after initial sync asks the shared check within and after its reuse window".

### G3. Review shows the first diagnostic when a fetch refuses after a successful probe

Reported: slice 1 — "A fetch that fails after a successful probe retains only Git’s last fatal line, so Review can still show the generic trailer."
Story clause: "An origin refusal reaching Review or initial sync shows Git's first error line"
Disposition: proved by slice 1: `dashboard/backend-tests/review/story-review-shared-check-notice.spec.ts` › "a fetch refusal after a successful probe keeps the confirmation with Git's first error".

## Proof and local gate

Focused proof composed as `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- <specs>` (E2E through `npm run --silent test:e2e -- <spec>`), with `NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` unset under `caffeinate -s -i`. Before landing, run the full dashboard backend group (the shared check and `ReviewInitialSync` are reached by launch and session backend specs) and every E2E spec using `holdLaterTrunkTransfers`. Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md) for every failing or flaky test.

Local gate accepted at `0147b52ce6991fd34645e3187d14f0c2a240e04c`. In an AC-powered checkout with concurrent worktree activity, `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- --workers=1` passed strictly with 2,253 passed and one skipped across both engines. The one-worker condition retained the default case timeout and the entire selection. `local-backend-gate.log.run.json` and `.proof.json` retain the command and exact selection. The 39-case slice 2 browser replay covers all retained held-transfer readers and the warm Review journey. The final slice's fallback removal was verified at the mounted Review boundary and across the backend Review group.
