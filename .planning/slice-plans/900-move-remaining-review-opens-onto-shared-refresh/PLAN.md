# Follow branch heads and remaining Review opens through the shared refresh

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh)

**Identity:** SEED-430#move-remaining-review-opens-onto-shared-refresh

**Split from:** [Plan 888](https://github.com/terryyin/open-dough/blob/cbf6cd647560f2660b0ec1b185e69f2174d637de/.planning/slice-plans/888-share-one-refresh-across-board-and-review/PLAN.md), former slices 6–9 and obligations G1–G2, on 2026-11-29. Plan 888 delivered its Done Review and one project refresh per server. This plan replaces that story's provisional remaining slices.

## Goal and scope

A developer watching a Taken story, a landing, a published session, or a cold project opens its Review on the same verified publication the Board shows. Concurrent Board and Review demand shares one origin check when that check covers both; a demand the running check cannot answer waits for the next eligible check on its original clock.

In scope: required refs on that demand without widening the Board's watch set; Taken, recorded and captured landings, and published-session comparisons on the confirmed trunk and covered branch heads, with their admission and refusal rules and local file reads; cold initial sync joining the shared check, including its progress, retry, exact resume, and the cold direct Done window with no second remote attempt; the failed-check Review notice; a bounded Taken live-tip fetch; and HTTP proof that the server's Board and Review routes share one check.

Outside this plan: the Board record cutover, expanded Intent and CI reads, and scheduled feedback reads. Bounding the live-tip fetch does not move CI comparison onto the shared refresh. Existing callers of shared repository and fetch code keep their behavior, including project browse.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md) keeps origin authoritative for published records. The Review repository fetches that history; the durable confirmation, not a Git ref or locally present objects, is what a reader may answer. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md) keeps each slice an externally proved increment.
- Follow the North Star on [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads). Reuse `ProjectRefresh`, `confirmOriginTrunk`, `SharedVerifiedOriginTrunk`, and `SharedObservation`. Done Review already reads the confirmed trunk through `openedConfirmedTrunk`. Change that check so a demand can require exact refs, and point Taken, landing, session, and cold opens at the same snapshot. Do not add a second refresh or a Review-specific fetch owner for these opens.
- One successful check yields one immutable result: configured source and credential context, trunk, covered branch heads or confirmed absences, required-ref coverage recorded apart from `branches`, and confirmation time. `branches` still feeds `formerlyWatched` and the Board's exposure. A ref the check never covered, a confirmed absence, and a failed verification stay distinct. The waiter owns its wait; the check owns its transport until it finishes. A caller who leaves does not cancel another caller's check. A fresh demand is answered only by a check begun after it asked.
- Required refs are a suitability condition on that shared result, like freshness, not a separate observation key. A running or settled check that lacks them does not answer the demand. The next check includes the Board's watched refs and the demanded refs in one advertisement. `SharedObservation.demand` gains a way to refuse a result that does not answer, so `SharedVerifiedOriginTrunk` can wait for the next generation and start it with the accumulated refs.
- The Taken live-tip fetch in `takenStoryEndpoints.ts` (`fetchTip`) stays the CI comparison's fetch of an advertised commit. Replace its unbounded `runGit` fetch with `fetchGitTransport`, the helper Review and named-target fetches already use. Leave head resolution through `gh` or Git as it is.
- Taken comparisons remembered for a later file read use `rememberedByKey`, keyed by the observed pin, as completed comparisons already do. The hand-rolled `builtComparisons` map goes away.
- A cold initial sync starts or joins this check and remains server-owned. The ordinary check stays bounded by the Board's read wait (`readWaitLimitMs`, 30s). A cold open keeps the existing never-synced window (50s): when the shared attempt reaches its bound, initial sync continues through the next owned, progress-bounded attempt. After a shared attempt has reached origin, a cold direct Done open does not start the legacy sync. Shutdown still stops the owned transport.
- A failed or unverified check after a recorded confirmation keeps that confirmation and words the Review notice as `reviewSyncFailure` already words a timeout or a transport failure, with no `gh did not answer` wrapper and no internal kind token such as `missing-trunk`.
- Follow the North Star on [test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support), [test boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e), and [acting as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows). Backend cases mount production handlers and real locally routed Git. The existing cold Review browser journey stays in `e2e/` and acts when the page allows. Remove the `reviewOnly` ancestry bypass in `holdLaterTrunkTransfers` once the cold flow shares the check. Add no test-support wrapper.

### File reorganization

`dashboard/server/originTrunkConfirmation.ts` is 246 lines at `a05281cf2`. Slice 2's required-ref edit is expected to put it over the 250-line check.

- Seam: the Git probe and fetch stay in `confirmOriginTrunk` (advertise, fetch the trunk candidate, verify the fetched commit, read the backlog). The durable commit — call `verifiedBoardBranches`, replace the confirmation record, and answer the former record when that write fails — moves beside `boardConfirmation.ts`, which already owns the record file. `confirmOriginTrunk` remains the function `SharedVerifiedOriginTrunk` calls.
- Callers: `sharedVerifiedOriginTrunk.ts` only.
- Preserved proof: `shared-verified-origin-trunk.spec.ts` and the Board cases in `story-review-shared-board-trunk.spec.ts`.
- Owner: slice 2.

`takenStoryEndpoints.ts` is 241 lines. Slice 3 and slice 4 edit it. If either edit crosses 250 lines, that slice moves `liveTipOf` and `fetchTip` beside `gitTargetFetch.ts` (163 lines), which already fetches an exact remote head, and leaves the claim and endpoint facts in place.

## Premises

Observed in this preparation checkout at `a05281cf26e1df13760fe309f4707acd941f877c`, Node v24.21.0, on 2026-11-30. Plan 888's suite run at `8708c45c6` is not reused: slices 1–6 of that plan changed these paths and have since landed.

| Claim | Observation |
| --- | --- |
| The shared check answers two demands with one fetch, a departed waiter does not cancel the other, and a fresh demand starts a new check. A Done open joined to a held Board check reads the confirmed revision. | `node scripts/test-backend.mjs story-review-shared-board-trunk.spec.ts shared-verified-origin-trunk.spec.ts --workers=1 --reporter=line` — 10 passed, 11.74s. The Done cases call `storyReview` directly; the Board read is HTTP. They do not request `/__agent-launch/review`. |
| Taken review still admits a published branch, refuses an unpublished head and an unlisted path, reads a named file with origin moved away, and an offline or spent-deadline reopen keeps the last sync without a further branch fetch. | Same command with `story-review-published-taken.spec.ts story-review-offline-sync.spec.ts` — those files passed in the 40-test run below. The implementation they reach is `publishedTakenReview` → `reviewSyncFailure` and `takenStoryClaim`, which resolves `origin/<ref>` (`storyReviewPublishedTaken.ts`, `takenStoryEndpoints.ts`). |
| Recorded landings, published sessions, and cold initial sync still pass their current journeys: exact pair, offline and timeout notices, local file reads, sync that outlives its callers, progress, shutdown, and exact resume. | `node scripts/test-backend.mjs story-review-published-taken.spec.ts story-review-offline-sync.spec.ts story-review-published-landing.spec.ts published-session-review.spec.ts review-initial-sync.spec.ts review-initial-sync-progress.spec.ts story-review-initial-sync.spec.ts --workers=1 --reporter=line` — 7 files, 40 passed, 22.33s. Landing opens still take a `ReviewRepositoryReader`. Session opens still call `reviewSyncFailure` and resolve `origin/<ref>` (`publishedSessionSource.ts`). Initial sync still fetches through `fetchInitialReviewTarget` (`reviewInitialSync.ts`). |
| A Done open with no recorded confirmation still falls back to the legacy sync, and a failed shared check's notice is built from `gitProblem` or `could not be verified (<kind>)`. | The shared-board spec's "before any shared confirmation" case passed. `openedConfirmedTrunk` (`storyReviewConfirmedTrunk.ts`) is the function that builds that notice and, with no confirmation, calls `reviewRepositoryRead`. |
| `fetchTip` fetches with unbounded `runGit`, not `fetchGitTransport`. | Read at this revision in `takenStoryEndpoints.ts`. No current CI-comparison spec reaches that function; those specs inject endpoint facts. Slice 4 adds the held-helper observation. |
| The files slice 2 and slices 3–4 edit are under 250 lines, and the required-ref edit will cross it. | `wc -l` at this revision: `originTrunkConfirmation.ts` 246, `takenStoryEndpoints.ts` 241, `gitTargetFetch.ts` 163, `sharedObservation.ts` 151, `sharedVerifiedOriginTrunk.ts` 129, `boardConfirmation.ts` 75. |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md). Run the focused backend and E2E selectors below with `caffeinate -s -i` on a fully awake Mac on AC power, as [AGENTS.md](../../../AGENTS.md) requires. Apply MakeMe and, for E2E changes, page objects before editing tests. Use `reviewChangesPage.ts` for Review controls. Keep default timeouts and drive held or failed boundaries through an observed event. On each slice, trace the changed contract through its callers, including request recorders, reference transactions, and transfer shims, and apply the project's post-change refactor and delivery workflow.

| Final promise | Owner and observable proof |
| --- | --- |
| A failed shared check's notice matches the existing Review wording | Slice 1. In `story-review-shared-board-trunk.spec.ts`, after a recorded confirmation, a timed-out, authentication-refused, and unverified check. Assert the visible problem text. The Board's recovery wording stays as it is. |
| A demand for an uncovered authorized ref shares the next check, on its original clock, without widening the Board watch | Slice 2. Extend `shared-verified-origin-trunk.spec.ts`: hold a check that does not include the ref; the demand waits; the next check advertises the watched refs and that ref once; a caller who leaves does not cancel the other; a fresh demand is not answered by a check that started too early. The recorded `branches` do not gain the required ref. Existing Board cases stay green. |
| Board and Taken Review show one verified branch head, and a Review file read makes no remote request | Slice 3. Mount `localBoundaries()` so the authenticated Board read and `GET /__agent-launch/review` share that mount's one `ProjectRefresh`. With trunk fixed and the published branch advancing, two Board readers and a Taken Review see one advertisement, the changed-branch transfer, and the same head. Replay the Taken admission, offline, deletion, and fetch-race cases against that check. A file switch with origin idle or gone makes no remote request. |
| The Taken live-tip fetch's helper exits when its caller stops | Slice 4. Drive `fetchTip` through `fetchGitTransport` against a local origin with `heldUploadPack`. Abort the caller and observe the helper exit, as the Review fetch cases do. |
| A landing comparison is admitted only at the confirmed trunk | Slice 5. Replay `story-review-published-landing.spec.ts` with the shared confirmation. A staged or legacy ref does not admit. The selected file or result is local, and the execution checkout stays absent where those cases require it. |
| A published session is admitted at the confirmed trunk | Slice 6. Replay `published-session-review.spec.ts`. A record already at the confirmed trunk is read with no remote request. A record that needs a sync joins the held check, and Board and Review then agree on the pin. A file for a record beyond confirmation is refused with origin idle. |
| Cold Review joins the shared check and resumes from its verified revision | Slice 7. Hold one initial transfer and observe a Board caller and Review share it; retry after an idle failure; resume at the exact verified target; shutdown after the owned transport has closed. A cold direct Done open keeps the never-synced window and does not start a legacy fetch after the shared attempt reached origin. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts`. Replay `authenticated-read-project-browse.spec.ts` unchanged. |

## Story obligations

### G1. Done Review and Board sharing unobserved at the mounted server (first reported in plan 888 slice 5)
Reported: slice 3 — "Case 1 still mounts the real Board read middleware and calls the production `storyReview` open directly with the same refresh."
Story clause: "Prove that the server's Board routes and Review routes share one check over HTTP"
Disposition: proved by slice 3: `story-review-taken-shared-boundaries.spec.ts` "two Board readers and a Taken Review share one check of the advancing branch, and a file read stays local" mounts `localBoundaries()` on one HTTP server; two authenticated Board reads and `GET /__agent-launch/review?taken=true` get the same head from one advertisement plus the changed-branch transfer.

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 7 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "Let cold Review's initial sync start or join the shared check, keep its progress and retry, and answer the corresponding resumed open from its verified revision."
Disposition: return

### G3. Shared check's own timeout observed through an injected failure
Reported: slice 1 — "The timeout and refusal cases replace `refresh.trunks.demand` with a stub, so no test drives a real check timeout or a real HTTPS refusal."
Story clause: "Given a recorded confirmation, a timed-out, refused, or unverified shared check leaves the last confirmed comparison in place."
Disposition: proved by slice 1: `story-review-shared-check-notice.spec.ts` "after a shared confirmation, a timed out check keeps it with origin's own notice" injects the exact `GhFailure({ kind: "timed-out" })` that `SharedVerifiedOriginTrunk.demand` throws at its 30s deadline (inspected at `sharedVerifiedOriginTrunk.ts:125`); the Review-wait timeout takes the `originDidNotAnswer` branch with the same wording. Refusal and unverified cases run through real Git.

### G4. A required branch head is advertised but not transferred
Reported: slice 2 — "The required branch's head is only advertised, not fetched, so its objects are not local."
Story clause: "using one observed pin throughout each open"
Disposition: proved by slice 3: `shared-origin-trunk-required-branch.spec.ts` observes one advertisement plus the required head's transfer into `refs/open-dough/board-stories/<hash>`, and a later fresh check advertising only; `story-review-taken-shared-boundaries.spec.ts` reads a Taken file over `GET /__agent-launch/review/file` with zero remote requests after origin moved away.

### G5. A branch covered only as required is not recorded for a later file read
Reported: slice 3 — "A branch covered only as `required` (not watched) is not recorded in the confirmation, so a later file read for it is refused."
Story clause: "using one observed pin throughout each open"
Disposition: no user cost "A developer watching a Taken story, a landing, a published session or a cold project on the Board can open its Review": the Taken open reads its claim at the confirmed trunk (`takenStoryClaim` with that trunk), and `watchedBranches` (`verifiedBoardBranches.ts`) watches every Taken entry's branch from the same backlog at that trunk, so an admitted Taken branch is always covered and recorded as watched; required-only coverage is reached only when the claim is absent there, which refuses admission before any file read.

### G6. The live-tip fetch's call site is reached only by typecheck
Reported: slice 4 — "no spec drives `takenStoryEndpoints` → `liveTipOf` end to end with real Git. The new spec tests `fetchAdvertisedCommit` directly."
Story clause: "bound the remote transport of the Taken live-tip fetch"
Disposition: proved by slice 4: `git-target-fetch-stalled.spec.ts` "stopping an advertised-commit fetch held in upload-pack ends its helper" holds upload-pack under `fetchAdvertisedCommit`, aborts the caller and observes the helper exit (red with the former `runGit` fetch); `liveTipOf` (`takenStoryEndpoints.ts`) passes its own `GitCall`, whose signal is the caller's, straight to that function with no other change, inspected in the slice diff.

### G7. Session case observes the Board through the shared demand, not the mounted route
Reported: slice 6 — "The Board side of the new case is the shared check's demand on the same `ProjectRefresh`, not the mounted `/__authenticated-read` route."
Story clause: "Concurrent Board and Review demand shares one check of origin when that check covers both."
Disposition: proved by slice 6: `published-session-shared-check.spec.ts` holds a Board demand on the mount's `ProjectRefresh` while a session publishes and observes Board and Review on one revision with one advertisement and one transfer; slice 3's `story-review-taken-shared-boundaries.spec.ts` observes that the mounted authenticated Board route answers through that same `ProjectRefresh` demand.

## Retrospective corrections

Plan 888's retrospective (independent read of `0c20cef4..ff8504b`, rechecked at `ff8504b`) left these for this plan. Plan 888 slice 6 corrected the recorded-landing listing gap, the Done-side comparison cache, and the duplicated cold Done specs before this story was split.

1. Wording: with a recorded confirmation, a failed check's notice is built from `gitProblem(error)` or the observed kind, so a `GhFailure` reads "gh did not answer: <kind>" and an unverified check "could not be verified (missing-trunk)". Slice 1.
2. The shared check's deadline is `readWaitLimitMs` (30s) while a never-synced Review gets 50s, and a timed-out check with no confirmation then runs the legacy sync. Slice 7 gives the cold open its existing window and makes no second remote attempt after the shared attempt reached origin.
3. `storyReviewPublishedTaken.ts` hand-rolls `builtComparisons` beside `rememberedByKey`. Slice 3 moves that cache onto `rememberedByKey`. `rememberedByKey.ts`'s header still says it serves CI answers; correct that comment in the same slice. `storyReviewCompletionMemo.ts`'s `syncFailure === undefined` guard and `localBoundaries.ts`'s header are already accurate enough to leave: the header says the launch boundary shares the refresh.

## Ordered slices

### 1. Word a failed shared check's Review notice like the existing notices

Type: Behavior

Status: done

Behavior: When the shared check fails or is unverified after a recorded confirmation, Review keeps that confirmation and uses the existing sync-notice wording: `origin did not answer within N seconds` for a timeout, the transport failure's own sentence for an unreachable or refused origin, and `origin's <ref> could not be verified` with no parenthetical kind for an unverified trunk. The notice does not say `gh did not answer` and does not include an internal category name.

Proof: Cover a timed-out, an authentication-refused, and an unverified check after a recorded confirmation in `story-review-shared-board-trunk.spec.ts`, asserting the problem text. Keep the Board's recovery wording unchanged.

Delivered: the notice cases live in `story-review-shared-check-notice.spec.ts` (split off to keep the Board spec under 250 lines; shared setup in `sharedBoardRefreshCase.ts`). Refusal and unverified cases run through real Git; the refusing upload-pack helper is `refusingUploadPack` in `verifiedOriginTrunkCase.ts`. A 401/403 `GhFailure` from the check now carries Git's failure as `cause`, and Review names its first `fatal:`/`error:` line, because `gitProblem`'s last line is Git's generic "and the repository exists." trailer.

Learning for slices 3 and 6: the legacy `reviewSyncFailure` and `reviewInitialSync.ts` still word a refused fetch with `gitProblem`'s last line, likely that same trailer. When those opens move onto the shared check, they take the shared notice; do not copy the legacy refusal wording.

### 2. Cover an authorized ref on the next shared check

Type: Behavior

Status: done

Behavior: A demand that names an exact ref the running or settled check did not cover waits for the next check on the demand's original deadline. That check advertises the Board's watched refs and the required ref together. The required ref is recorded as coverage apart from `branches`, so the Board's watch set and exposure do not grow. A caller who leaves does not cancel the check another caller still needs. A fresh demand is not answered by a check that began before it asked.

Proof: Extend `shared-verified-origin-trunk.spec.ts` with a held check that lacks the ref, the next check's single advertisement, a departed waiter, a fresh demand, and an unchanged `branches` list. Keep the existing shared-check cases green. Perform this slice's file reorganization of `originTrunkConfirmation.ts` before the edit crosses 250 lines.

Delivered: `SharedObservation.demand` takes an `answers` predicate (a demand always accepts a check it started); `SharedVerifiedOriginTrunk.demand` takes `required` and starts each check with every waiting demand's required branches; `confirmOriginTrunk(source, signal, required)` returns `required` coverage apart from `branches` and does not record it. Cases live in `shared-origin-trunk-required-branch.spec.ts`. The record commit moved to `committedBoardConfirmation` in `boardConfirmation.ts`; the `verifiedBoardBranches` call stayed in `originTrunkConfirmation.ts` because its failure handling uses `transportOutcome`. Required heads are advertised but not yet transferred (G4, slice 3).

### 3. Open Taken Review on the confirmed branch head

Type: Behavior

Status: done

Behavior: Given existing watchers, branch-only progress serves two Board readers and a Taken Review from one verified result. The Review uses that result's trunk and covered branch head for the whole open, including a later file read, and revalidates the claim at that trunk before using the branch. Admission and refusal stay as they are: an unpublished head, an unlisted path, and a pin that is only staged or left on a legacy ref do not admit. A fetch race or a failed required check keeps the former readable state and confirmation time. A confirmed absence stays distinct from those failures.

Proof: Mount `localBoundaries()` and observe the Board branch head and the Review head through the authenticated read route and `/__agent-launch/review`, counting one advertisement and the changed-branch transfer. Replay `story-review-published-taken.spec.ts` and `story-review-offline-sync.spec.ts` against the shared check, holding the shared probe or transfer rather than the legacy sync, and preserving their deadline, notice, and no-extra-request outcomes. This is G1.

Delivered: Taken opens ask the shared check for the trunk, read the claim there, and demand again with `required: [branch]` only when that result did not cover the branch (`storyReviewTakenPin.ts`). The required head is transferred into its Board-owned ref and verified. Taken comparisons for later file reads are kept in `rememberedByKey` by observed pin. A failed check keeps the recorded confirmation with the shared notice; a branch that moved during the transfer leaves the whole check unverified, so the notice names the trunk (`origin's main could not be verified`). A deleted branch is a confirmed absence: `unavailable` with no sync notice. Before any shared confirmation the open still falls back to the legacy sync (slice 7). Cases: `story-review-taken-shared-boundaries.spec.ts`.

Load note: during the refactor rerun two `story-review-completed-merge-gaps.spec.ts` cases hit the 5 s default under load ~11–12 (another worktree's Playwright run); the spec passed alone at ~1 s per test and in the full rerun. Watch CI for a recurrence.

### 4. Bound the Taken live-tip fetch

Type: Behavior

Status: done

Behavior: The fetch of an advertised Taken branch tip owns Git and its transport helper through `fetchGitTransport`. Stopping the caller exits that helper. Resolving the tip through `gh` or Git is unchanged, and this fetch is not the Review comparison's pin.

Proof: Against a local origin, hold the upload-pack for `fetchTip`, abort the caller, and observe the helper exit. Do not require the CI adapter or an injected endpoint fact.

Delivered: `fetchTip` became `fetchAdvertisedCommit(remote, commit, call)` in `gitTargetFetch.ts`, fetching through `fetchGitTransport`; `liveTipOf` calls it. Case: `git-target-fetch-stalled.spec.ts` "stopping an advertised-commit fetch held in upload-pack ends its helper".

Learnings from the refactor pass: `launchLandingGit.ts` still fetches a named landing target through unbounded `runGit` (slice 5 reads landings; bound it there only if slice 5 reaches that fetch). The held-upload-pack-plus-helper-pid setup repeats in `review-repository-stalled-fetch.spec.ts`, `story-review-taken-shared-boundaries.spec.ts` and `observation/revisionStreamBoundary.ts`; a slice that adds another copy should make it one MakeMe step instead.

### 5. Open a recorded landing on the confirmed trunk

Type: Behavior

Status: done

Behavior: A recorded or captured landing uses the confirmed trunk for publication containment, choices, and the selected pair. A named saved file or result continues to use local Git under its existing exact comparison bounds. A later staged or unverified candidate, including a legacy tracking ref, grants no access.

Proof: Replay `story-review-published-landing.spec.ts` with a shared confirmation and a conflicting staging or legacy ref. Observe the selected file or result, zero remote requests for that read, and the execution checkout absent where those cases require it.

Delivered: landing opens read through `confirmedTrunkRead` → `openedConfirmedTrunk` → `demandedTrunk`; a captured landing is contained in the confirmed trunk, a recorded landing reads its completion and landing there, and named file/result reads use `lastConfirmedTrunk` with no remote request. A Board ref and `origin/main` planted at an unconfirmed landing do not admit. The legacy fallback before any confirmation remains (slice 7). `launchLandingGit.ts` is not reached by these opens. `story-review-published-landing.spec.ts` is at 250 lines.

### 6. Open a published session on the confirmed trunk

Type: Behavior

Status: done

Behavior: A session whose record is already at the confirmed trunk is read immediately, with no remote request. A session open that needs a sync joins the project check within its existing deadline and uses that result's trunk for the UUID, story, and comparison bounds. A file read for a record beyond confirmation stays refused without contacting origin.

Proof: Replay `published-session-review.spec.ts`. Publish a session while a real check is held, then observe that Board and Review agree on the new pin and that the named file read makes zero remote requests.

Delivered: session opens read through `lastConfirmedTrunk` when the confirmation already holds the record (no remote request) and otherwise join the shared check through `confirmedTrunkRead`; file reads use `reviewedFileInput` and never sync. Follow-up session reads get the mount's `ProjectRefresh`. The legacy fallback before any confirmation remains (slice 7). Cases: `published-session-shared-check.spec.ts`. Near the 250-line limit: `verifiedOriginTrunkCase.ts` 248, `publishedSessionCase.ts` 240.

Learning for slice 7: the upload-pack `call`-line count is repeated in four specs (`published-session-shared-check`, `story-review-taken-shared-boundaries`, `observation/revisionStreamBoundary.ts`, `observation/authenticated-read-verified-branches`). Before slice 7 adds held-transfer setup, move the upload-pack helpers (`heldUploadPack`, `abandonableHelper`, `refusingUploadPack`, `bareReview`, `readUntilClosed`, `signalFifo`, `releaseWhenFinished`) out of `verifiedOriginTrunkCase.ts` into their own module and give `heldUploadPack` a call-count reader.

CI repair (run 46329727414, e2e `intent-published-range-source.spec.ts` "a stale line Follow up…"): slice 6 moved follow-up file admission onto the last confirmation, which nothing at launch refreshes, so a record origin no longer published was admitted. A follow-up launch naming a published-session file now asks the shared check fresh (`launchFileAdmission`), falling back to the last confirmation when the check fails; the published-session readers merged into `publishedSessionSourceAt(source, trunk, admission)`.

### 7. Resume cold Review from the shared initial check

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the same project refresh and remains alive while history progresses even if its initiating caller leaves. The exact verified target answers the corresponding resume. An idle or failed attempt keeps the existing status and retry, and shutdown stops the owned transport. A Board reader can leave at its shorter wait while the cold attempt continues. A cold direct Done open uses the existing never-synced window on this check and does not start a legacy remote fetch after the shared attempt has reached origin. A Done open after the handoff asks the shared check and may reuse a recent result.

Proof: At the real initial-sync and Review endpoints, hold one initial transfer and observe the shared Board and Review wait, retry after an idle failure, exact verified resume, and shutdown after the owned transport has closed. Run `review-initial-sync.spec.ts`, `review-initial-sync-progress.spec.ts`, `story-review-initial-sync.spec.ts`, and `e2e/review/story-review-initial-sync.spec.ts`. Remove the `reviewOnly` bypass in `holdLaterTrunkTransfers`. Replay `authenticated-read-project-browse.spec.ts` with its current behavior. This is G2.

## Preparation assessment

Slice-plan refinement was not needed: the provisional branch-head slice held four independent outcomes, and this plan already gives each its own slice, maps every story promise above to one owner, and stays at seven slices.

No remaining slice-specific concern. The cold browser journey is slice 7's proof; it was not re-run while planning because the server initial-sync specs above already passed at this revision.
