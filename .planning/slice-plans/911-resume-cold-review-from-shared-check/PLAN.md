# Resume cold Review from the shared check

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check)

**Identity:** SEED-430#resume-cold-review-from-shared-check

**Split from:** [Plan 900](https://github.com/terryyin/open-dough/blob/fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d/.planning/slice-plans/900-move-remaining-review-opens-onto-shared-refresh/PLAN.md) (SEED-430#move-remaining-review-opens-onto-shared-refresh), former slice 7, obligation G2 and its retrospective corrections, on 2026-11-30.

## Goal and scope

A developer opening Review on a never-synced project gets one shared origin
check: its initial sync starts or joins the Board's check, keeps progress and
retry, and resumes at the Board confirmation that check records, with no
second remote attempt. Corrections to the opens plan 900 delivered come first.

Included: the story's Scope and Key examples. Excluded: changing project
browse, Intent or CI reads beyond stopping the shared refresh at shutdown;
SEED-435's CI inputs (its dependency waits on slice 3's proof).

## Current decisions

- **Resume from the Board confirmation.** Initial sync's `ready` revision is
  the confirmation the shared check records under `refs/open-dough/board/*`;
  `forReview` compares the resume against that confirmation, and Review keeps
  no second trunk tracking record (developer, 2026-11-30).
- **The shared refresh closes at shutdown.** `ProjectRefresh` gains `close()`;
  `SharedVerifiedOriginTrunk` aborts running checks and awaits their Git
  transport. The launch boundary's close (`launchBoundary.ts`, which already
  awaits `reviewInitialSync.close()`) or the server owner in
  `localBoundaries.ts` awaits it (developer, 2026-11-30).
- **A cold check is progress-bounded.** With no recorded confirmation, the
  check's fetch runs with `--progress` under `whileGitProgresses` and the
  never-synced inactivity window (50s, `reviewSyncBounds.neverSyncedMs`);
  otherwise it keeps `readWaitLimitMs` (30s). Waiters keep their own waits.
  "Reached origin" means the check's `ls-remote` probe answered (developer,
  2026-11-30).
- **No legacy remote Review sync.** Every open asks only the shared check;
  before any confirmation a failed check answers the last Review sync locally
  (`fetchedTarget`) with the failure notice (developer, 2026-11-30).
- Required-branch failure fails only its demand; a moved watched branch is
  named in the notice (developer, 2026-11-30).
- Per the North Star's test-support rule, test changes add no wrapper; slice 5
  moves existing helpers and removes the four repeated call-line counts.

## Correction findings

From the execution retrospective of SEED-430#move-remaining-review-opens-onto-shared-refresh (independent read of `64af03b6e..860253ce7`, rechecked at `79df489a7`, 2026-11-30). Provenance: plan 900 slices 3 and 6 and its CI repair `860253ce7`.

1. **Fresh launch admission refuses on a slow origin.** `followUpFileAdmission.ts` passes one `admissionBound()` signal to `publishedSessionSourceAt`, which spends it on the trunk demand and then on `commitOf`; a hanging origin returns the recorded fallback with the bound nearly spent, `commitOf` swallows the abort, and `sourceAt` throws `unknownSession()` ("This project published no such session."). `openedPublishedSessionSource` already gives the answered trunk its own read budget (`bounds.admission()` after the check settles).
2. **Required-only Taken branch files are refused.** The Board watch (`branchReachability.ts`) requires an `execution` profile with a unique claim in the Taken list; `liveClaimsAt` (`takenStoryLiveClaims.ts`) does not, so a Taken open can require a branch the Board does not watch. Required coverage is not recorded (`originTrunkConfirmation.ts`), and file reads use `recordedPin`, which reads only recorded watched `branches`, so the read refuses "not published on origin".
3. **Taken file reads lost the last-sync fallback.** With no recorded confirmation the open uses `legacyPin` (`refs/remotes/origin/*`) but the file read uses `recordedPin`, which answers nothing; Done, landing and session file reads fall back through `lastConfirmedTrunk` → `fetchedTarget`. The legacy open also calls `pin.head(branch)` twice.
4. The trunk/recorded/legacy three-way is duplicated between `openedTakenPin` and `openedConfirmedTrunk`; findings 2–3 diverge there. `storyReviewConfirmedTrunk.ts`'s header and `ReviewTrunkReader` comment still name only Done and landing.
5. **A required branch's failure fails the whole check.** In `confirmed()` (`originTrunkConfirmation.ts`), a required head that moved during transfer returns `rejected` and a transport error `unavailable` for the whole check, before `committedBoardConfirmation`; a Board reader sharing it gets 502 and the confirmation does not advance.
6. **The notice blames trunk for a moved story branch.** A watched branch racing the transfer makes `verifiedBoardBranches` return undefined and every Review shows "origin's main could not be verified" (asserted in `story-review-taken-shared-boundaries.spec.ts`).

## Decisive premises

Observed 2026-11-30 at `043fabdee` in this workspace (Node 24.21.0, after
`npm ci` exit 0; Homebrew Bash first on `PATH`; `caffeinate -s -i`;
`NO_COLOR`, `FORCE_COLOR`, `GIT_ALTERNATE_OBJECT_DIRECTORIES` unset; load 5–6).
No scratch edit was made.

| Premise and consuming operation | Result-bearing observation | Remainder |
| --- | --- | --- |
| Focused backend proof runs green before edits (slices 1–9) | `npm run --silent test:dashboard:backend -- backend-tests/review/review-initial-sync.spec.ts backend-tests/review/review-initial-sync-progress.spec.ts backend-tests/review/story-review-initial-sync.spec.ts backend-tests/review/shared-origin-trunk-required-branch.spec.ts backend-tests/review/story-review-taken-shared-boundaries.spec.ts backend-tests/intent/authenticated-read-project-browse.spec.ts`: 6 files, 21/21 passed, 16.4 s. | None. |
| E2E initial-sync journey runs green before edits (slice 9) | `npm run --silent test:e2e -- e2e/review/story-review-initial-sync.spec.ts` exit 0, 11 s. | None. |
| Initial sync resumes from Review's tracking ref, not the confirmation (slice 9) | `ReviewInitialSync.forReview` (`reviewInitialSync.ts`) compares `locallyReadableReviewTarget` (`verifiedRef` on `refs/remotes/origin/<ref>`) with its `ready` revision from `fetchInitialReviewTarget`; the shared check fetches only `+refs/heads/<ref>:refs/open-dough/board/<ref>` with `--refmap=` (`originTrunkConfirmation.ts`). | The change replaces this path, so slice 9's proof observes the new resume directly. |
| The shared check has a wall-clock deadline and no shutdown (slices 6, 8) | `SharedVerifiedOriginTrunk` defaults `deadline` to `AbortSignal.timeout(readWaitLimitMs)`; `ProjectRefresh` holds only `pinned` and `trunks`; `launchBoundary.ts` close awaits `reviewInitialSync.close()` alone. | Slice 6's held-transfer case observes shutdown. |
| The E2E initial-sync spec bypasses the Board check (slice 9) | `e2e/review/story-review-initial-sync.spec.ts:40` holds with `{ reviewOnly: true }`, which lets the Board probe and fetch through (`dashboard/test-support/laterTrunkTransfers.ts`). | Slice 9 removes the option. |

## Ordered slices

### 1. Admit a follow-up file from the last confirmation when the fresh check times out

Type: Behavior

Status: done

Behavior: A follow-up launch naming a published-session file asks the shared check fresh; when that check times out or fails, the launch reads the record at the last confirmation with its own read budget and admits it, rather than refusing it as unpublished. A record origin no longer publishes is still refused when the check answers.

Proof: A backend case on `launchFileAdmission` / `admitFollowUpFile` (none exists; the launch backend tests stub `admitFile`): a held origin whose check ends at its bound admits at the recorded trunk; an answered check that no longer publishes the record refuses. Replay `e2e/intent/intent-published-range-source.spec.ts`. Correction finding 1.

Accepted (2026-11-30): `follow-up-published-session-admission.spec.ts` (file admission, refusal, G3 session selection); 53 related backend tests after refactor (`s1-refactor-bounds`), E2E replay passed. Learning: the check's request must not share the admission bound, or it races the equal sync deadline and rethrows instead of falling back; `admissionBounds(trunk, request?)` in `publishedSessionSource.ts` now builds every published-session bounds object.

### 2. Read a Taken Review's files at the head its open used

Type: Behavior

Status: done

Behavior: A Taken Review opened on a branch the shared check covered only as a required ref reads its files from the Board-owned kept head with no remote request; before any shared confirmation, a Taken file read uses the last Review sync locally. Done, landing, session and Taken opens share one reader for the trunk/recorded/last-sync choice, and the comments name all four.

Proof: Backend Taken cases: a profile the Board does not watch opens and reads a file with zero remote requests; an offline Taken open with no confirmation opens and reads a file. Replay `story-review-taken-shared-boundaries.spec.ts`, `story-review-published-taken.spec.ts`, `story-review-offline-sync.spec.ts`. Correction findings 2–4.

Accepted (2026-11-30): `story-review-taken-unwatched-branch.spec.ts` (unwatched Taken branch reads at its kept head with no remote request) and `story-review-offline-sync.spec.ts` (offline Taken open with no confirmation reads from the last Review sync), both red at HEAD; all `backend-tests/review` 325/325 after refactor (`s2-refactor-consumers`). `chosenTrunk` in `storyReviewConfirmedTrunk.ts` is now the one trunk/recorded/last-sync choice; Taken reads an unwatched branch through `keptHead`.

### 3. Keep the Board's confirmation when a required branch fails, and name a moved branch

Type: Behavior

Status: done

Behavior: When a required branch races or fails during a shared check, the check records trunk and the watched branches and answers the Board; a required branch absent on origin is a confirmed absence whose kept head no longer answers. When a watched story branch moves during the check, the Review notice names that branch rather than origin's trunk; the confirmation time and former readable state are kept as now.

Proof: Extend `shared-origin-trunk-required-branch.spec.ts` with a required branch moved during a held transfer while a Board demand shares the check: the Board answer and the recorded confirmation advance, the requiring demand does not. Add a required branch absent on origin answered as a confirmed absence (`head: null`) whose Taken read no longer answers its kept head (G4); SEED-435's dependency waits on that proof and this isolation. Update the race case in `story-review-taken-shared-boundaries.spec.ts` to assert the branch-naming notice. Replay `authenticated-read-verified-branches.spec.ts`, and trace the new `unconfirmed` verified field and `rejected` branch to every consumer (Board authenticated-read projection, Done and landing opens). Correction findings 5–6.

Overrun (2026-11-30): the first attempt reached 20.4 active minutes (story overrun 1). Its code is parked uncommitted in the workspace: `requiredBranchCoverage.ts` (new), `originTrunkConfirmation.ts`, `verifiedBoardBranches.ts`, `sharedVerifiedOriginTrunk.ts`, `storyReviewConfirmedTrunk.ts`, and both specs above; `s3-proof-1` passed 6/6 (moved required branch, confirmed absence with G4, branch-naming race notice). Remaining: the `authenticated-read-verified-branches.spec.ts` replay (not selected by that run) and the consumer trace review. Failed sizing assumption: one slice carried Board isolation, confirmed absence with kept-ref deletion, and the requiring demand's Review experience; the last is split into slice 4.

Accepted (2026-11-30): `s3-replay-3` (proof record: 12 selected, all expected) covers both new cases in `shared-origin-trunk-required-branch.spec.ts`, the branch-naming race case in `story-review-taken-shared-boundaries.spec.ts`, `authenticated-read-verified-branches.spec.ts` and `story-review-shared-check-notice.spec.ts`; consumers of `unconfirmed`, `rejected.branch`, `{branches}|{moved}` and `movedBranch` traced. Learning: Playwright specs under the backend runner pass silently; read `OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` to confirm selection.

### 4. Keep a requiring Taken open readable when its branch fails

Type: Behavior

Status: done

Behavior: When the branch a Taken open required moves or fails during the shared check, that open answers at the advanced recorded confirmation with the branch's former kept head and a notice naming that branch; it neither refuses nor reads the moved head.

Proof: A Taken-open boundary case in `dashboard/backend-tests/review/` holds a transfer while the required branch moves: the Taken Review opens, reads a file at the former kept head, and shows "origin's <branch> could not be verified". In the same moved-branch race, a Done open's notice names the moved branch (G5). Replay `story-review-taken-shared-boundaries.spec.ts`. Split from slice 3 at its overrun.

Accepted (2026-11-30): `story-review-taken-unwatched-branch.spec.ts` › "a required branch that moves during the shared transfer keeps the Taken Review at its former kept head and the advanced confirmation, with a notice naming that branch" and the G5 Done case; `s4-proof-6` (14 selected, all passed, typecheck included). Tests only: slice 3's product already behaved as promised. Learning: `heldUploadPack`'s `heldFrom` must land on the transfer call, not the probe, or no race occurs.

### 5. One held upload-pack module counts origin calls

Type: Structure

Status: done

Change: Move `heldUploadPack`, `abandonableHelper`, `refusingUploadPack`, `bareReview`, `readUntilClosed`, `signalFifo` and `releaseWhenFinished` out of `backend-tests/review/verifiedOriginTrunkCase.ts` into their own module, and give `heldUploadPack` a call-count reader that replaces the upload-pack `call`-line counts repeated in `published-session-shared-check`, `story-review-taken-shared-boundaries`, `observation/revisionStreamBoundary.ts` and `observation/authenticated-read-verified-branches`. Enables slice 6's held-transfer shutdown case and slices 7–9's "one remote attempt" assertions.

Proof: Every spec importing the moved helpers (37 importers of `verifiedOriginTrunkCase.ts`) passes unchanged in outcome; the four call-count sites read the new counter.

Accepted (2026-11-30): helpers live in `dashboard/backend-tests/support/heldUploadPack.ts` with `calls()`; 20 importers import it directly; `s5-importers` (192 selected, all passed, typecheck included) and `s5-e2e` (`project-read-recovery`, `transient-read-recovery`). Refactor pass skipped: this Structure slice is the planned test-helper refactor and moved the helpers unchanged.

### 6. Stop the shared refresh at server shutdown

Type: Behavior

Status: done

Behavior: A server closing while a shared check holds a transfer aborts that check; shutdown completes only after its Git transport has closed. Waiters on the check are answered as departed or failed, never left hanging.

Proof: A backend case holds one shared transfer, closes the server boundary, and observes the held upload-pack's transport closed before close resolves (`readUntilClosed`). Replay `authenticated-read-project-browse.spec.ts` and `review-initial-sync.spec.ts`.

Accepted (2026-11-30): `observation/authenticated-read-shutdown.spec.ts` (red with the refresh close a no-op; `s6-red-1`); `s6-repro-2` broad group 1188/1188. `localBoundaries.ts` owns a `dough-project-refresh` close boundary; `SharedVerifiedOriginTrunk.close()` aborts and awaits running checks.
Wrap-up follow-up (refactor pass, not in scope): the in-flight promise set settled at close now has five copies (`sharedVerifiedOriginTrunk.ts`, `doneMarks.ts`, `launchAdmission.ts`, `ownedAttempts.ts`, `reviewInitialSync.ts`).

### 7. Every Review open asks only the shared check

Type: Behavior

Status: done

Behavior: Done, Taken, landing and published-session opens make no legacy remote Review sync. Before any confirmation, a failed or timed-out check answers the last Review sync locally with the failure notice; with no earlier sync, the open reports the failure. A cold direct Done open makes no second remote attempt.

Proof: Backend cases: a project with an earlier Review sync and no confirmation opens a Done and a Taken Review offline at that sync with the notice, and the held origin sees one call; a stalled cold Done open sees one origin call. Replay `story-review-offline-sync.spec.ts`, `story-review-published-landing.spec.ts`, `published-session-shared-check.spec.ts`, `story-review-taken-shared-boundaries.spec.ts`.

Accepted (2026-11-30): `story-review-shared-board-trunk.spec.ts` (Done offline at the last sync after one call; stalled cold Done reports after one call) and `story-review-offline-sync.spec.ts` (Taken offline at the last sync after one call); `s7-review2` 357 selected, all passed. `reviewRepositoryRead` is removed; `chosenTrunk`'s `lastSync` reads `fetchedTarget` locally with the check's notice. Learnings for slice 9: the initial-sync handoff (`reuseVerifiedTrunk`, `covers` in `reviewRepository.ts`, used by `storyReview.ts`) remains and is removed with the owned fetch (G2); held-origin cases must close their `ProjectRefresh` or the check's `ls-remote` outlives the case.

### 8. Bound a cold shared check by progress

Type: Behavior

Status: done

Behavior: With no recorded confirmation, the shared check's transfer continues while Git reports progress and ends only after 50s without it; a synced project keeps the 30s deadline. A Board reader leaves at its 30s wait while the cold transfer continues, and a later demand joins it. A cold direct Done open waits the never-synced window on the check and, when origin stalls, reports "origin did not answer within 50 seconds".

Proof: Backend cases with an injected inactivity window: a progressing held transfer outlives the Board's wait and confirms; an idle one fails at the window; the cold Done notice carries the 50-second wording. Replay `shared-origin-trunk-required-branch.spec.ts` and `authenticated-read-verified-branches.spec.ts`.

Accepted (2026-11-30): `shared-origin-trunk-cold-progress.spec.ts` (progressing cold transfer outlives the Board's wait and a later demand joins; idle cold transfer fails at the window; cold Done names the 50-second window) and `verified-origin-trunk-deadline.spec.ts` (synced keeps 30s); `s8-proof-1`, `s8-proof-4` (review + observation 614/614), `s8-proof-3` (launches, sessions, intent). `story-review-shared-board-trunk.spec.ts` offline cases now give the open 2s, since the check reads the local confirmation before its probe (10 repeats under load, `s8-proof-5`).

### 9. Resume cold Review from the shared initial check

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the shared check and stays alive while history progresses even after its initiating caller and a Board reader leave. Its `ready` revision is the recorded Board confirmation, which answers the corresponding resumed open. An idle or failed attempt shows failed with the existing retry, which starts a new shared check. A Done open after the handoff asks the shared check and may reuse a recent result. The `ReviewInitialSync` owned fetch is removed.

Proof: At the real initial-sync and Review endpoints, hold one initial transfer and observe the Board and Review share it (one origin call), retry after an idle failure, and the exact verified resume. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts` with the `reviewOnly` option removed from `holdLaterTrunkTransfers`. Replay `authenticated-read-project-browse.spec.ts` unchanged. Owns G2.

## Story obligations

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 4 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "A Done open after the initial-sync handoff asks the shared check and may reuse a recent result."
Disposition: receiving slice 9

### G3. Follow-up session selection drops a session on a slow origin
Reported: slice 1 — "`dashboard/server/followUpStory.ts` `followUpStorySessions` still passes one `admissionBound()` as both request and admission to `openedPublishedSessionSource`. That has the same race and spent-budget problem."
Story clause: "a follow-up launch whose fresh check times out admits from the last confirmation"
Disposition: proved by slice 1: `dashboard/backend-tests/launches/follow-up-published-session-admission.spec.ts` › "a selected session at the last confirmation is still read after the fresh check ends at its bound" (fails with one shared `admissionBound()` restored)

### G4. A kept head outlives a required branch deleted on origin
Reported: slice 2 — "A kept head can outlive a branch that was later deleted, if only a required check saw the deletion."
Story clause: "a Taken Review whose branch is covered only as a required ref reads its files"
Disposition: proved by slice 3: `shared-origin-trunk-required-branch.spec.ts` › "a required branch deleted on origin is a confirmed absence, and a Taken read no longer answers its kept head" (`s3-replay-3`)

### G5. Done and landing notices name a moved branch without a spec
Reported: slice 3 — "Done and landing opens: they now also name the moved story branch in their notice. No spec asserts that wording for them."
Story clause: "Given a watched story branch that moves during the check, the Review notice names that branch, not origin's trunk."
Disposition: proved by slice 4: `story-review-shared-check-notice.spec.ts` › "after a shared confirmation, a watched story branch that moves during the check keeps it and names that branch" (`s4-proof-6`)

## Proof and local gate

Each slice runs its focused proof through the project runners, composed as
`npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- <specs>`
(E2E specs through `npm run --silent test:e2e -- <spec>`), with
`NO_COLOR`, `FORCE_COLOR` and `GIT_ALTERNATE_OBJECT_DIRECTORIES` unset under
`caffeinate -s -i`. Slices 6–8 change shared Review and refresh paths, so
before landing run the full dashboard backend group locally (AGENTS.md local
gate; full suites only where planned). Open defect owned by this execution: `observation/authenticated-read-incident-record-restart.spec.ts` failed once ("socket hang up" right after `Restarted`, load ~12, `s6-proof-2`) and passed in 19 later runs including the same broad group and load 14–21 (`s6-repro-1..3`); no path from slice 6's close was found (Vite closes the old HTTP server before close hooks). The local gate's full backend run must pass it; any recurrence is diagnosed with server output captured before landing.

Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failing or flaky test.

## Plan review

Refined at slice 3's overrun (2026-11-30): slice 3 split into 3 and 4
(nine slices, within the ten allowed when splitting the slice in progress).
Slices 1–4 are independent corrections with their own proof loops, slice 5 is
Structure for slice 6's case and the call-count assertions, and 6–9 build one cold-check model (shutdown, one
read path, progress bound, initial sync on it) in dependency order. No remaining slice-specific concern was identified.
