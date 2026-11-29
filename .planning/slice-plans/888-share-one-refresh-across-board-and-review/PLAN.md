# Share one project refresh across Board and Review

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review)

**Identity:** SEED-430#share-one-refresh-across-board-and-review

**Split into:** [Plan 900](../900-move-remaining-review-opens-onto-shared-refresh/PLAN.md) (former slices 6–9 and obligations G1–G2) on 2026-11-29, at the developer's choice, after slice 6 returned holding independent outcomes beyond the slice limit.

**Split from:** [Plan 823](https://github.com/terryyin/open-dough/blob/00f50db1827d870ecd899ba2e3cde097f7c38300/.planning/slice-plans/823-follow-published-progress-from-local-git/PLAN.md), former slices 2 and 7, on 2026-11-27.

## Goal and scope

Share the verified trunk publication used by Board open, Refresh, revision observation (SSE and HTTP), and Done Review opens that need to check origin. Keep each caller's deadline and existing workflow, including the cold initial sync and local reads of admitted comparisons. Keep the last readable state when the refresh fails. End stalled or aborted remote transports before releasing their repository slot.

Required refs, Taken, landing, published-session and cold initial-sync Review on the shared refresh, and the mounted-server sharing proof, moved to [plan 900](../900-move-remaining-review-opens-onto-shared-refresh/PLAN.md). The Board record cutover, expanded Intent and CI reads, and scheduled feedback reads are outside this plan. Preserve present Intent browse and CI comparison callers at the shared storage and transport boundaries.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md) keeps origin authoritative for published records, and the execution checkout and machine-local review evidence distinct. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md) guides the domain model and incremental external proof.
- Follow the North Star on [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads). Extend the existing [Review repository](../../../dashboard/server/reviewRepositoryStorage.ts), [verified Board check](../../../dashboard/server/verifiedOriginTrunk.ts) and [shared observation](../../../dashboard/server/sharedObservation.ts). The Board check already probes exact refs, compares fetched heads to advertised heads and records a durable confirmation. The separate [Review fetch owner](../../../dashboard/server/gitTargetFetch.ts) coalesces exact fetches and serializes mutations. Reuse its cancellation and mutation ownership where the operation needs it. The production [boundary mount](../../../dashboard/server/localBoundaries.ts) supplies one project refresh to the authenticated reads and launch/Review routes for the server lifetime.
- One successful check yields one immutable result for its consumers: configured source and credential context, trunk, covered branch heads or confirmed absences, and confirmation time. Keep the existing distinction between when a check began and when it confirmed state. Store the verified snapshot atomically using [durable JSON replacement](../../../dashboard/server/durableJsonReplacement.ts). Git refs used to stage a candidate and local object presence alone confer no authority. Keep the previous confirmed objects reachable across failed publication, including after a ref rewrite. Distinguish a ref that the check never covered, confirmed absence after a successful advertisement, and failed verification. Preserve the Board's backlog availability check and Review's own admission checks over the pins.
- An ordinary Review reopen may join a suitable running check and still asks for an observation when no compatible check is running. Within one open, reuse its observation, including the exact resumed initial result when eligible. Keep the Board's existing reuse window and fresh generation semantics. Use the same ref coverage and freshness rule for Board and Review. The waiter owns its wait and the check owns its transport through closure. The ordinary check has its own bounded transport lifetime (with enough time for a cold Review's existing window). An initial sync shares a running check when it can use its result. If that check reaches its owner bound, initial sync can continue through the next owned, progress-bounded attempt. Its lifecycle remains server-owned.
- Follow the North Star on [test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support), [test boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e) and [page interactions](../../NORTH-STAR.md#act-as-soon-as-the-page-allows). Use directly mounted production handlers with real locally routed Git and controlled transport for backend cases. Preserve the real Chromium journey where the browser behavior is the subject. Use existing builders/page objects and remove the ancestry-based fixture bypass when the cold flow shares the check.

## Premises and baselines

Observed in the established preparation checkout at `8708c45c6`, Node 24.21.0 and AC power.

| Consuming operation | Observation | Remaining proof |
| --- | --- | --- |
| The two quiet remote writers return on cancellation and free their repository slot for retry | A one-off `caffeinate -s -i node --experimental-transform-types --input-type=module` probe invoked production `syncedReviewRepository(source, signal)` and `fetchGitTarget("origin", "main", call)` separately against isolated local Git origins. Each client's `remote.origin.uploadpack` gate reported its helper PID before cancellation. In both paths the caller rejected immediately, the helper was still alive 300 ms later, and a second fetch on the same repository was still waiting. Releasing the gate let the retry finish. Both origins and gates were removed. | Slices 1–2 turn the reproduction into discriminating maintained proof, including actual helper exit and verified retry without releasing the stalled transfer. |
| Board emits a local verified head and preserves its confirmation on an origin move or failed advertisement | The backend baseline below passed the local Git deadline cases, the five shared-check cases and all three real-origin verified-branch journeys. The branch race retained the former pin and time. A failed probe after deletion kept the former head until a successful probe confirmed absence. The shared-check cases observed a departed or short waiter, separate projects and a fresh generation within reuse. Plan 853 slice 4's retained local Git observation measured cold trunk as one advertisement and one fetch, warm unchanged trunk as one advertisement. | Slices 3–5 apply those observations to one Board/Done Review check; plan 900 owns branch heads. Count actual upload-pack operations and observe both readers' resulting pins. |
| Review admits the comparison or session at published evidence, keeps exact-file reads local, and reports warm versus cold failure | The backend baseline below passed Done and Taken selection and file cases, both origin-offline variants, the spent-deadline case, recorded landings and explicit published sessions. The Done overlap held an actual reference transaction and observed one fetch. Taken cases refused an unpublished head and unlisted path and read approved files with origin moved away. Published-session cases observed exact UUID admission and refusal of a session beyond the last sync. The Intent browse group passed its cold coalescing, warm pin and refusal cases. | Slice 5 replays the Done cases; plan 900 replays Taken, landing and session cases with a shared confirmed snapshot, including proof that mutable aliases and staged pins cannot confer admission. |
| Initial sync owns its work after request departure, reports progress, and hands back an exact verified target | The backend baseline below passed the initial-sync status and handoff cases, including target mismatch, continued operation after caller departure, progress beyond the former per-open limit, idle retry and shutdown killing the process group. | Plan 900 slice 4 joins the initial attempt and Board at the real server mount and preserves the cold browser journey. |

Backend baseline, 69 Vitest cases and 3 retained backend Playwright cases passed:

```sh
caffeinate -s -i npm run test:dashboard:backend -- verified-origin-trunk-deadline.spec.ts shared-verified-origin-trunk.spec.ts authenticated-read-verified-branches.spec.ts story-review-completed-shared-fetch.spec.ts story-review-completed.spec.ts story-review-published-taken.spec.ts story-review-offline-sync.spec.ts review-initial-sync.spec.ts review-initial-sync-progress.spec.ts story-review-initial-sync.spec.ts published-session-review.spec.ts story-review-published-landing.spec.ts authenticated-read-project-browse.spec.ts --workers=1 --reporter=line
```

E2E baseline, all four Chromium cases passed. The visible Board retained its
revision and time through failure and a stale reply, staggered tabs reused the
same observation, and the remaining cold Review pane resumed the shared initial
sync after the other pane closed.

```sh
caffeinate -s -i npm run test:e2e -- e2e/review/story-review-initial-sync.spec.ts e2e/observation/shared-observer-check-reuse.spec.ts e2e/observation/board-refresh-recovery.spec.ts --workers=1 --reporter=line
```

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md). Run focused backend and E2E selectors assigned below with `caffeinate -s -i` on a fully awake Mac on AC power, as required by [AGENTS.md](../../../AGENTS.md). Apply MakeMe and, for E2E changes, Page Objects selection before editing tests. Use the existing `reviewChangesPage.ts` for Review controls. Keep default timeouts and drive held/failed boundaries through an observed event. Run the consumer trace on the changed contracts for each slice, including request recorder, reference transaction and transfer shim callers, and apply the project's post-change refactor and delivery workflow.

| Final promise | Owner and observable proof |
| --- | --- |
| Quiet Review and named-target transport lifetimes | Slices 1–2. Held real transport reports its PID. Abort the last waiter, observe helper exit, then observe a new fetch and its verified result. |
| Coalescing and bounded departure for Board and Done Review | Slices 3–5. In a real-origin, held-check scenario, observe a Board read and a Done Review open on one refresh, then counts and exact returned pins. |
| Done comparison selection and exact local reads | Slice 5. Observe Done comparisons and existing refusal cases. Switch files with origin unavailable and check diff/text. |

## Story obligations

### G1. Done Review and Board sharing unobserved at the mounted server
Reported: slice 5 — "Case 1 still mounts the real Board read middleware and calls the production `storyReview` open directly with the same refresh."
Story clause: "Share the check across Board open, manual Refresh, live observation (including the HTTP fallback), and Done Review opens that need trunk."
Disposition: owner changed "cold initial sync joining the shared check, and the mounted-server proof that Board and Review routes share one check"

### G2. A Done open after an initial-sync handoff asks the shared check
Reported: slice 5 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "Keep Done comparison selection and exact-file admission."
Disposition: owner changed "cold initial sync joining the shared check"

### G3. Done Review drops recorded landing choices after origin moves
Reported: slice 6 — "Since fc5d1a8 the Done open no longer runs the legacy sync. The shared check fetches only into `refs/open-dough/board/<ref>`, so `refs/remotes/origin/<ref>` stays at the last legacy sync"
Story clause: "Existing callers of shared repository and fetch code retain their behavior."
Disposition: proved by slice 6: `story-review-shared-board-trunk.spec.ts` case listing a recorded landing with the tracking ref behind origin (fails on the prior code); `story-review-prior-landing`, `-historical-choice`, `-stored-runs` and `-published-landing` pass

## Ordered slices

### 1. End a stalled quiet Review transfer

Type: Behavior

Status: done

Behavior: When the last waiter of a quiet Review fetch aborts while upload-pack is held, Git and the helper close and the next sync can complete without releasing that held helper. A remaining waiter can still get the result.

Proof: Add a Vitest producer-boundary case on `syncedReviewRepository` with a real origin and an entered/PID gate, following the observed abort reproduction. Recheck the published Review offline, shared-fetch and initial-sync selectors above. Route this remote fetch through `fetchGitTransport`, keeping local mutations on `runGitUntilClosed`.

Delivered: `review-repository-stalled-fetch.spec.ts` fails on the prior code (the helper survives) and passes now; the recheck selectors and every consumer-trace suite passed. `heldUploadPack({ abandonable: true })` with `abandonableHelper` in `verifiedOriginTrunkCase.ts` is the reusable held-helper gate for slice 2. One `story-review-offline-sync.spec.ts:80` timeout at load ~50 passed in three reruns and awaits CI's verdict. Quiet fetch failures now carry `GitFailure` "Git could not fetch the published history." with the fatal line as stderr.

### 2. Release the named-target fetch after its transport closes

Type: Behavior

Status: done

Behavior: A stalled `fetchGitTarget` terminates its helper after the last waiter aborts and lets a subsequent fetch start on the same common Git directory. Existing concurrent callers still share the exact-target fetch.

Proof: Drive a held upload-pack through `fetchGitTarget`, independently observe its PID exit and verify the next fetch completes. Retain the sibling-worktree held transaction and CI comparison proof through existing named-fetch callers. Run `git-target-fetch.spec.ts`, `git-target-fetch-process.spec.ts`, `story-review-completed-shared-fetch.spec.ts` and the affected CI comparison cases listed by the consumer trace.

Delivered: `git-target-fetch-stalled.spec.ts` fails on the prior code and passes now; the named-fetch, shared-fetch, published-session range and `ci-comparison-*` suites passed. `takenStoryEndpoints.ts` `fetchTip` still fetches the advertised Taken head through plain `runGit`; slice 6 owns it.

### 3. Expose the Board's verified snapshot as a project refresh

Type: Structure

Status: done

Change: Keep one check generation and reuse clock per configured source/origin/credential context. Expose its confirmed snapshot and explicit coverage to readers, keeping Board projection (backlog admission, pinned-text publication and session observation) at its consumer boundary. In the 250-line `verifiedOriginTrunk.ts`, separate the remote candidate verification and confirmation from that projection as a cohesive seam. Keep Board answers behaviorally identical while exposing a typed input for waiter freshness and wait bound. Keep the watch set derived from the verified Board records.

Enables: Slice 5's Done Review consumer.

Proof: `shared-verified-origin-trunk.spec.ts`, `verified-origin-trunk-deadline.spec.ts`, `authenticated-read-verified-branches.spec.ts` and the Board refresh/revision-stream selectors. Inspect generation start, timeout, confirmation and retained-state observations. Preserve the legacy Review readers until their owning slices move them.

Delivered: `originTrunkConfirmation.ts` owns remote verification and the durable confirmation (`confirmOriginTrunk`); `verifiedOriginTrunk.ts` keeps the Board projection (`projectOnBoard`). In the confirmed snapshot's `branches`, a listed `null` head is a confirmed absence and an unlisted branch was never covered. `OriginTrunkDemand` already carried `waitMs` and `fresh`. The exact required-ref input moved to slice 6, its first consumer: Taken claims on the verified backlog are already watched, so the uncovered case is a branch outside the running check.

### 4. Share one project refresh across the server's Board and Review routes

Type: Structure

Status: done

Change: Move the Board's `PinnedTexts` and `SharedVerifiedOriginTrunk` out of the authenticated-read boundary into one project-refresh owner created once in `localBoundaries.ts` for the server lifetime, and supply it to `installAuthenticatedReadMiddleware` and the launch/Review middleware (`launchBoundary.ts`). Review demands then reach the same generation and reuse clock as Board open, Refresh and revision observation. Keep Board answers and every Review answer behaviorally identical; no Review reader consumes the refresh yet. `authenticatedRead.ts` is 241 lines, so the owner takes its own module rather than growing that file.

Enables: Slice 5's Done Review consumer.

Proof: The Board refresh, revision-check and revision-stream selectors, `shared-verified-origin-trunk.spec.ts`, `authenticated-read-verified-branches.spec.ts`, the launch/Review boundary specs the consumer trace reaches, and the Board observation E2E selectors run for slice 3.

Split from: slice 4 on 2026-11-29, before implementation. The return found the mount change and the Done reader chain (`launchBoundaryAnswer.ts` → `storyReview.ts` → `storyReviewPublished.ts` → `storyPublishedEndpoints.ts`) to be independent outcomes.

Delivered: `projectRefresh.ts` owns the pinned texts and shared trunk check; `localBoundaries()` creates one per server mount and passes it to the authenticated read boundary, and direct test mounts build their own. The launch boundary takes no refresh yet: lint refuses an unread parameter, so slice 5 adds it with its consumer. The full backend group passed except 35 default-timeout cases in 12 `launches/agent-launch-*` files at load 33–45; those files passed 43/43 alone, and CI's verdict settles them. All 112 traced E2E specs passed.

### 5. Open Done Review on the Board's confirmed trunk

Type: Behavior

Status: done

Behavior: A Done Review that needs trunk and a compatible Board open or manual Refresh share the publication check. Review derives completion and named files from the confirmed pin. Reopen on failure keeps a readable prior comparison and its sync notice, or explains cold unavailability.

Proof: Mount the real Board and Review open handlers with the same project refresh, a real origin, and a held check. Observe one advertisement, the necessary fetch, Board revision, Review completion and local files. Seed an earlier Review repository with its legacy sync state to prove preserved offline continuity until the first shared confirmation. Once a shared confirmation exists, Review reads it with no fallback to mutable legacy tracking refs. Use the explicit confirmed trunk in the shared `publishedStoryEndpoints` reader path and retain the CI checkout adapter's fetched-target behavior. Retain Done selection, tree and refusal coverage from `story-review-completed*.spec.ts`. Adapt the old reference-transaction witness to the actual verification boundary. `confirmOriginTrunk` already fetches into `refs/open-dough/board/<branch>` inside the Review repository, so Review reads the confirmed revision with no fetch of its own. The demand's `waitMs` is what remains of `storyReviewWaitMs` on the open's `ReviewSyncDeadline`. `checkoutStoryEndpoints` keeps resolving its own fetched target. The legacy `reviewRepositoryRead` serves only while no shared confirmation is recorded. Pass the `localBoundaries()` refresh to `installAgentLaunchMiddleware` here, with the Review demand that reads it.

Delivered: `storyReviewConfirmedTrunk.ts` asks the server's refresh within the open's remaining wait, answers the last recorded confirmation with its notice when the check fails, and uses the legacy Review sync only before any shared confirmation. `publishedStoryEndpoints` takes the explicit trunk; the CI checkout and landing readers keep `fetchedTarget`. `story-review-shared-board-trunk.spec.ts` observes one advertisement and one fetch for a Board read and a Done open on one refresh, no fallback to moved legacy refs, legacy-only offline continuity and cold unavailability. The added check pushed the near-limit `merge-edits`/`merge-gaps` cases past the default timeout at four workers, because each named file read recomputed the whole completion review. A bounded completion memo keyed on repository, published and completion commits (`storyReviewCompletionMemo.ts`) and one history per open repaired it: the Done group now runs at 0.62× the slice 4 base. `story-review-completed-last-sync.spec.ts` and `story-review-completed-file-reuse.spec.ts` join the Done selectors; `session-attachment-admission.spec.ts` and `session-attachment-storage.spec.ts` replace `session-attachment-boundary.spec.ts`.

### 6. List a Done Review's recorded landing choices at its confirmed trunk

Type: Behavior

Status: done

Behavior: A Done open lists its recorded landing choices against the trunk revision it confirmed, not the legacy tracking ref, so a choice stays listed after origin moves past the last legacy sync. Retire the open's dead `syncFailure` guard in the completion memo and correct the `localBoundaries.ts` and `rememberedByKey.ts` headers.

Source: the retrospective's independent read at `ff8504b` (finding 1, with finding 4's Done-side residue and finding 5), moved from plan 900 on 2026-11-29 at the developer's choice to correct it before landing.

Proof: Extend `story-review-shared-board-trunk.spec.ts` (or the recorded-landing spec it reaches) with origin advanced past the last legacy sync and a recorded landing, and observe `runs` lists it; show it fails on the prior code. Drop the never-synced case in `story-review-completed-last-sync.spec.ts` that the shared spec's cold case already proves, and narrow its offline reopen case to its distinct file-diff claim, naming the surviving cases. Replay `story-review-prior-landing`, `story-review-historical-choice`, `story-review-stored-runs` and the Done group.

Delivered: `publishedStoryReview` lists a Done open's recorded landing choices at the target the open confirmed and returns them as `review.runs`; `publishedLandings` takes that target explicitly, and `recordedLandingReview` keeps the fetched `origin/<ref>` until plan 900 moves it. `story-review-shared-board-trunk.spec.ts` holds the tracking ref behind origin and observes the landing listed; it fails on the prior code. `story-review-completed-last-sync.spec.ts` keeps "a synced Done review reopened offline reads its file diff" and "an opened Done review refuses a completion beyond its last sync without an origin request". An abort during the lookup now answers `unavailable`, as an abort during derivation already did.

## Preparation assessment

Separate slice-plan refinement was unnecessary after the provisional outline
was replaced with eight bounded slices and mapped proof. Execution split slice
4 in two and then the story at slice 5; plan 900 holds the remainder. The retrospective's landing-choice regression became slice 6. The sequence extends
the same refresh and pin contract as consumers move onto it. No remaining
slice-specific concern was identified in the reviewed plan.

## Execution complete

Product advice: Keep [Follow branch heads and remaining Review opens through the shared refresh](../../seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh) first in the backlog; it opens with the retrospective's remaining corrections ([plan 900](../900-move-remaining-review-opens-onto-shared-refresh/PLAN.md) slice 1 for the shared-check notice wording, slice 5 for the cold direct-open window). The landing-choice regression was corrected before landing in slice 6. Refine plan 900 within the slice limit: its Taken slice already holds several outcomes.
