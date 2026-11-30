# Resume cold Review from the shared check

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check)

**Identity:** SEED-430#resume-cold-review-from-shared-check

**Status:** awaiting story refinement — not ready for slice-plan refinement or execution

**Split from:** [Plan 900](https://github.com/terryyin/open-dough/blob/fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d/.planning/slice-plans/900-move-remaining-review-opens-onto-shared-refresh/PLAN.md) (SEED-430#move-remaining-review-opens-onto-shared-refresh), former slice 7, obligation G2 and retrospective correction 2, on 2026-11-30. Plan 900 delivered Taken, landing and published-session opens on the shared check (slices 1–6). Its execution stopped slice 7 before editing; the stop report's premise gaps are the story's Open decisions.

## Provisional input

Everything below is carried from plan 900 as input for story refinement and replanning. Old slice readiness does not apply.

### Former decision

- A cold initial sync starts or joins this check and remains server-owned. The ordinary check stays bounded by the Board's read wait (`readWaitLimitMs`, 30s). A cold open keeps the existing never-synced window (50s): when the shared attempt reaches its bound, initial sync continues through the next owned, progress-bounded attempt. After a shared attempt has reached origin, a cold direct Done open does not start the legacy sync. Shutdown still stops the owned transport.

### Former retrospective correction

The shared check's deadline is `readWaitLimitMs` (30s) while a never-synced Review gets 50s, and a timed-out check with no confirmation then runs the legacy sync. Slice 7 gives the cold open its existing window and makes no second remote attempt after the shared attempt reached origin.

### Former proof row

| Final promise | Owner and observable proof |
| --- | --- |
| Cold Review joins the shared check and resumes from its verified revision | Slice 7. Hold one initial transfer and observe a Board caller and Review share it; retry after an idle failure; resume at the exact verified target; shutdown after the owned transport has closed. A cold direct Done open keeps the never-synced window and does not start a legacy fetch after the shared attempt reached origin. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts`. Replay `authenticated-read-project-browse.spec.ts` unchanged. |

### Learning

The upload-pack `call`-line count is repeated in four specs (`published-session-shared-check`, `story-review-taken-shared-boundaries`, `observation/revisionStreamBoundary.ts`, `observation/authenticated-read-verified-branches`). Before a slice adds held-transfer setup, move the upload-pack helpers (`heldUploadPack`, `abandonableHelper`, `refusingUploadPack`, `bareReview`, `readUntilClosed`, `signalFifo`, `releaseWhenFinished`) out of `verifiedOriginTrunkCase.ts` into their own module and give `heldUploadPack` a call-count reader. Plan 900 slices 3, 5 and 6 kept a legacy remote sync before any shared confirmation in the Taken (`storyReviewTakenPin.ts`), landing and session opens (`openedConfirmedTrunk`, `publishedSessionSource.ts`).

## Correction findings

From the execution retrospective of SEED-430#move-remaining-review-opens-onto-shared-refresh (independent read of `64af03b6e..860253ce7`, rechecked at `79df489a7`, 2026-11-30). Provenance: plan 900 slices 3 and 6 and its CI repair `860253ce7`.

1. **Fresh launch admission refuses on a slow origin.** `followUpFileAdmission.ts` passes one `admissionBound()` signal to `publishedSessionSourceAt`, which spends it on the trunk demand and then on `commitOf`; a hanging origin returns the recorded fallback with the bound nearly spent, `commitOf` swallows the abort, and `sourceAt` throws `unknownSession()` ("This project published no such session."). `openedPublishedSessionSource` already gives the answered trunk its own read budget (`bounds.admission()` after the check settles).
2. **Required-only Taken branch files are refused.** The Board watch (`branchReachability.ts`) requires an `execution` profile with a unique claim in the Taken list; `liveClaimsAt` (`takenStoryLiveClaims.ts`) does not, so a Taken open can require a branch the Board does not watch. Required coverage is not recorded (`originTrunkConfirmation.ts`), and file reads use `recordedPin`, which reads only recorded watched `branches`, so the read refuses "not published on origin". Plan 900's G5 "no user cost" judgment missed this divergence.
3. **Taken file reads lost the last-sync fallback.** With no recorded confirmation the open uses `legacyPin` (`refs/remotes/origin/*`) but the file read uses `recordedPin`, which answers nothing; Done, landing and session file reads fall back through `lastConfirmedTrunk` → `fetchedTarget`. The legacy open also calls `pin.head(branch)` twice, fetching the branch twice.
4. The trunk/recorded/legacy three-way is duplicated between `openedTakenPin` and `openedConfirmedTrunk`; findings 2–3 diverge there. `storyReviewConfirmedTrunk.ts`'s header and `ReviewTrunkReader` comment still name only Done and landing.
5. **A required branch's failure fails the whole check.** In `confirmed()` (`originTrunkConfirmation.ts`), a required head that moved during transfer returns `rejected` and a transport error `unavailable` for the whole check, before `committedBoardConfirmation`; a Board reader sharing it gets 502 and the confirmation does not advance. Developer decision (2026-11-30): record the trunk and watched branches and fail only the demand that required the branch.
6. **The notice blames trunk for a moved story branch.** A watched branch racing the transfer makes `verifiedBoardBranches` return undefined and every Review shows "origin's main could not be verified" (asserted in `story-review-taken-shared-boundaries.spec.ts`). Developer decision (2026-11-30): name the branch that moved.

## Story obligations

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 4 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "Let cold Review's initial sync start or join the shared check, keep its progress and retry, and answer the corresponding resumed open from its verified revision."
Disposition: return

## Ordered slices

### 1. Admit a follow-up file from the last confirmation when the fresh check times out

Type: Behavior

Status: planned

Behavior: A follow-up launch naming a published-session file asks the shared check fresh; when that check times out or fails, the launch reads the record at the last confirmation with its own read budget and admits it, rather than refusing it as unpublished. A record origin no longer publishes is still refused when the check answers.

Proof: A backend case on `launchFileAdmission` / `admitFollowUpFile` (none exists; the launch backend tests stub `admitFile`): a held origin whose check ends at its bound admits at the recorded trunk; an answered check that no longer publishes the record refuses. Replay `e2e/intent/intent-published-range-source.spec.ts`. Correction finding 1.

### 2. Read a Taken Review's files at the head its open used

Type: Behavior

Status: planned

Behavior: A Taken Review opened on a branch the shared check covered only as a required ref reads its files from the Board-owned kept head with no remote request; before any shared confirmation, a Taken file read uses the last Review sync locally, and the legacy open fetches the branch once. Done, landing, session and Taken opens share one recorded-pin reader for the trunk/recorded/legacy choice.

Proof: Backend Taken cases: a profile the Board does not watch opens and reads a file with zero remote requests; an offline Taken open with no confirmation opens and reads a file; the legacy open makes one branch fetch. Replay `story-review-taken-shared-boundaries.spec.ts`, `story-review-published-taken.spec.ts`, `story-review-offline-sync.spec.ts`. Correction findings 2–4.

### 3. Keep the Board's confirmation when a required branch fails, and name a moved branch

Type: Behavior

Status: planned

Behavior: When a required branch races or fails during a shared check, the check records trunk and the watched branches and answers the Board; only the demand that required the branch keeps its former state with a notice. When a watched story branch moves during the check, the Review notice names that branch rather than origin's trunk; the confirmation time and former readable state are kept as now.

Proof: Extend `shared-origin-trunk-required-branch.spec.ts` with a required branch moved during a held transfer while a Board demand shares the check: the Board answer and the recorded confirmation advance, the requiring demand does not. Add a required branch absent on origin answered as a confirmed absence (`head: null`); SEED-435's dependency waits on that proof and this isolation. Update the race case in `story-review-taken-shared-boundaries.spec.ts` to assert the branch-naming notice. Replay `authenticated-read-verified-branches.spec.ts`. Correction findings 5–6.

### 4. Resume cold Review from the shared initial check

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the same project refresh and remains alive while history progresses even if its initiating caller leaves. The exact verified target answers the corresponding resume. An idle or failed attempt keeps the existing status and retry, and shutdown stops the owned transport. A Board reader can leave at its shorter wait while the cold attempt continues. A cold direct Done open uses the existing never-synced window on this check and does not start a legacy remote fetch after the shared attempt has reached origin. A Done open after the handoff asks the shared check and may reuse a recent result.

Proof: At the real initial-sync and Review endpoints, hold one initial transfer and observe the shared Board and Review wait, retry after an idle failure, exact verified resume, and shutdown after the owned transport has closed. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts`. Remove the `reviewOnly` bypass in `holdLaterTrunkTransfers`. Replay `authenticated-read-project-browse.spec.ts` with its current behavior. This is G2.
