# Resume cold Review from the shared check

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check)

**Identity:** SEED-430#resume-cold-review-from-shared-check

**Status:** awaiting story refinement — not ready for slice-plan refinement or execution

**Split from:** [Plan 900](../900-move-remaining-review-opens-onto-shared-refresh/PLAN.md) (SEED-430#move-remaining-review-opens-onto-shared-refresh), former slice 7, obligation G2 and retrospective correction 2, on 2026-11-30. Plan 900 delivered Taken, landing and published-session opens on the shared check (slices 1–6). Its execution stopped slice 7 before editing; the stop report's premise gaps are the story's Open decisions.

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

## Story obligations

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 1 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "Let cold Review's initial sync start or join the shared check, keep its progress and retry, and answer the corresponding resumed open from its verified revision."
Disposition: return

## Ordered slices

### 1. Resume cold Review from the shared initial check

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the same project refresh and remains alive while history progresses even if its initiating caller leaves. The exact verified target answers the corresponding resume. An idle or failed attempt keeps the existing status and retry, and shutdown stops the owned transport. A Board reader can leave at its shorter wait while the cold attempt continues. A cold direct Done open uses the existing never-synced window on this check and does not start a legacy remote fetch after the shared attempt has reached origin. A Done open after the handoff asks the shared check and may reuse a recent result.

Proof: At the real initial-sync and Review endpoints, hold one initial transfer and observe the shared Board and Review wait, retry after an idle failure, exact verified resume, and shutdown after the owned transport has closed. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts`. Remove the `reviewOnly` bypass in `holdLaterTrunkTransfers`. Replay `authenticated-read-project-browse.spec.ts` with its current behavior. This is G2.
