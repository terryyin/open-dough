# Follow branch heads and remaining Review opens through the shared refresh

**Source:** [SEED-430](../../seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh)

**Identity:** SEED-430#move-remaining-review-opens-onto-shared-refresh

**Status:** awaiting story refinement — not ready for slice-plan refinement or execution.

**Split from:** [Plan 888](../888-share-one-refresh-across-board-and-review/PLAN.md), former slices 6–9 and obligations G1–G2, on 2026-11-29. Plan 888 delivered slices 1–5 on its story branch (last published `fc5d1a8884c3d4d0d5d3c994bdfb907565e4bcb6`). Resume through `dough-story-refinement` and plan realignment; the slices below are provisional input.

## Goal and scope

Open Taken, landing, published-session and cold Review on the server's shared project refresh, with required refs on its demand and proof at the mounted server. Keep each caller's deadline and existing workflow. The Board record cutover, expanded Intent and CI reads, and scheduled feedback reads are outside this plan.

## Delivered base from plan 888

- `originTrunkConfirmation.ts` (`confirmOriginTrunk`) confirms trunk and watched branches; `verifiedOriginTrunk.ts` (`projectOnBoard`) projects onto the Board. A listed `null` branch head is a confirmed absence; an unlisted branch was never covered.
- `projectRefresh.ts` (`ProjectRefresh`) is created once per server mount in `localBoundaries()` and passed to the authenticated read and launch boundaries.
- Done Review reads the confirmed trunk through `storyReviewConfirmedTrunk.ts`; named file reads reuse completion facts through `storyReviewCompletionMemo.ts`.
- Quiet Review and named-target fetches run through `fetchGitTransport`, with the held-helper gate `heldUploadPack({ abandonable: true })` and `abandonableHelper` in `verifiedOriginTrunkCase.ts`.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md) keeps origin authoritative for published records, and the execution checkout and machine-local review evidence distinct. [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md) guides the domain model and incremental external proof.
- Follow the North Star on [one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads). Extend the existing [Review repository](../../../dashboard/server/reviewRepositoryStorage.ts), [verified Board check](../../../dashboard/server/verifiedOriginTrunk.ts) and [shared observation](../../../dashboard/server/sharedObservation.ts). The Board check already probes exact refs, compares fetched heads to advertised heads and records a durable confirmation. The separate [Review fetch owner](../../../dashboard/server/gitTargetFetch.ts) coalesces exact fetches and serializes mutations. Reuse its cancellation and mutation ownership where the operation needs it. The production [boundary mount](../../../dashboard/server/localBoundaries.ts) supplies one project refresh to the authenticated reads and launch/Review routes for the server lifetime.
- One successful check yields one immutable result for its consumers: configured source and credential context, trunk, covered branch heads or confirmed absences, and confirmation time. Keep the existing distinction between when a check began and when it confirmed state. Store the verified snapshot atomically using [durable JSON replacement](../../../dashboard/server/durableJsonReplacement.ts). Git refs used to stage a candidate and local object presence alone confer no authority. Keep the previous confirmed objects reachable across failed publication, including after a ref rewrite. Distinguish a ref that the check never covered, confirmed absence after a successful advertisement, and failed verification. Preserve the Board's backlog availability check and Review's own admission checks over the pins.
- An ordinary Review reopen may join a suitable running check and still asks for an observation when no compatible check is running. Within one open, reuse its observation, including the exact resumed initial result when eligible. Keep the Board's existing reuse window and fresh generation semantics. Use the same ref coverage and freshness rule for Board and Review. The waiter owns its wait and the check owns its transport through closure. The ordinary check has its own bounded transport lifetime (with enough time for a cold Review's existing window). An initial sync shares a running check when it can use its result. If that check reaches its owner bound, initial sync can continue through the next owned, progress-bounded attempt. Its lifecycle remains server-owned.
- Follow the North Star on [test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support), [test boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e) and [page interactions](../../NORTH-STAR.md#act-as-soon-as-the-page-allows). Use directly mounted production handlers with real locally routed Git and controlled transport for backend cases. Preserve the real Chromium journey where the browser behavior is the subject. Use existing builders/page objects and remove the ancestry-based fixture bypass when the cold flow shares the check.

## Premises and baselines

Observed in plan 888's preparation checkout at `8708c45c6`, Node 24.21.0 and AC power. Recheck after refinement where plan 888 slices 1–5 changed the path.

| Consuming operation | Observation | Remaining proof |
| --- | --- | --- |
| Board emits a local verified head and preserves its confirmation on an origin move or failed advertisement | The backend baseline below passed the local Git deadline cases, the five shared-check cases and all three real-origin verified-branch journeys. The branch race retained the former pin and time. A failed probe after deletion kept the former head until a successful probe confirmed absence. The shared-check cases observed a departed or short waiter, separate projects and a fresh generation within reuse. Plan 853 slice 4's retained local Git observation measured cold trunk as one advertisement and one fetch, warm unchanged trunk as one advertisement. | Slices 3–4 apply those observations to one Board/Review check. Count actual upload-pack operations and observe both readers' resulting pins. |
| Review admits the comparison or session at published evidence, keeps exact-file reads local, and reports warm versus cold failure | The backend baseline below passed Done and Taken selection and file cases, both origin-offline variants, the spent-deadline case, recorded landings and explicit published sessions. The Done overlap held an actual reference transaction and observed one fetch. Taken cases refused an unpublished head and unlisted path and read approved files with origin moved away. Published-session cases observed exact UUID admission and refusal of a session beyond the last sync. The Intent browse group passed its cold coalescing, warm pin and refusal cases. | Slices 3–5 replay the affected cases with a shared confirmed snapshot, including proof that mutable aliases and staged pins cannot confer admission. |
| Initial sync owns its work after request departure, reports progress, and hands back an exact verified target | The backend baseline below passed the initial-sync status and handoff cases, including target mismatch, continued operation after caller departure, progress beyond the former per-open limit, idle retry and shutdown killing the process group. | Slice 6 joins the initial attempt and Board at the real server mount and preserves the cold browser journey. |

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
| Coalescing, freshness, required refs and bounded departure | Slices 3–4. In a real-origin, held-check scenario, observe demand at the mounted Board and Review routes, then counts and exact returned pins. Exercise fresh demand, a second source, departure and an uncovered branch without restarting the caller's clock. |
| Branch-only progress, confirmed absence and atomic recovery | Slice 3. Keep trunk fixed while a watched branch advances. With two Board subscribers and an open Review, assert one advertisement covering the watched refs, the changed branch transfer and the same head. Exercise deletion, unavailability and a fetch race with prior verified state. |
| Published comparison selection and exact local reads | Slices 3–5. Observe Taken, landed and published-session comparisons and existing refusal cases. Switch files with origin unavailable or measured idle and check diff/text. |
| Progress-owned cold sync and exact resume | Slice 6. Observe cold status, transfer progress and expiry, retry and shutdown. Join it from Board, resume Review at the exact verified target, and count origin requests. |

## Story obligations

### G1. Done Review and Board sharing unobserved at the mounted server (first reported in plan 888 slice 5)
Reported: slice 3 — "Case 1 still mounts the real Board read middleware and calls the production `storyReview` open directly with the same refresh."
Story clause: "Prove that the server's Board routes and Review routes share one check over HTTP"
Disposition: return

### G2. A Done open after an initial-sync handoff asks the shared check (first reported in plan 888 slice 5)
Reported: slice 6 — "after an initial-sync handoff, a Done open now always asks the shared check, which may reuse a recent result. Previously the handoff let it skip the remote step."
Story clause: "Let cold Review's initial sync start or join the shared check, keep its progress and retry, and answer the corresponding resumed open from its verified revision."
Disposition: return

## Retrospective corrections

Plan 888's retrospective (independent read of `0c20cef4..ff8504b`, rechecked at `ff8504b`) found:

1. Regression (fc5d1a8): a Done open no longer runs the legacy sync, but `storyReview.ts` still lists recorded landing choices through `recordedLandingChoices` → `publishedLandings` (`storyReviewPublishedLanding.ts`), which resolves `origin/<ref>` and whose comment says the open "has just synced the Review repository". The shared check fetches only into `refs/open-dough/board/<ref>`, so once origin moves past the last legacy sync the Done Review silently drops its recorded landing choices. `story-review-shared-board-trunk.spec.ts` does not observe `runs`.
2. Drift: the shared check's deadline is `readWaitLimitMs` (30 s) while a never-synced Review gets 50 s (`reviewRepository.ts`), and `ReviewSyncDeadline.of` reads a `lastSync` the shared check never writes. A timed-out check with no confirmation then runs the legacy sync in the remaining time (`storyReviewConfirmedTrunk.ts`): two remote attempts.
3. Wording: with a recorded confirmation, a failed check's notice is built from `gitProblem(error)` or the observed kind, so a `GhFailure` reads "gh did not answer: <kind>" and an unverified check "could not be verified (missing-trunk)", unlike the existing Review notices.
4. Residue: `storyReviewPublishedTaken.ts` hand-rolls an LRU (`builtComparisons`) beside the new `rememberedByKey`-based `storyReviewCompletionMemo.ts`; `rememberedByKey.ts`'s header still says it serves CI answers; `storyReviewCompletionMemo.ts`'s `syncFailure === undefined` guard is always true; `localBoundaries.ts`'s header says the authenticated read boundary owns the refresh although the launch boundary shares it.
5. Test cost: `story-review-completed-last-sync.spec.ts`'s never-synced case duplicates `story-review-shared-board-trunk.spec.ts`'s cold case, and its offline-reopen case overlaps the shared spec's recorded-confirmation case; both build real-Git fixtures in the near-limit Done group.

Slices 1–2 below correct 1, 3, 4 (Done side) and 5 before the remaining work; slice 3's Taken work moves `builtComparisons` onto `rememberedByKey`, and slice 6 (cold initial sync) owns 2.

## Ordered slices

Provisional. Plan 888's attempt at its slice 6 (slice 3 here) returned it unstarted after about 2 active minutes as holding independent outcomes: (a) required refs on the shared demand, with a cohesive split of the 246-line `originTrunkConfirmation.ts` into probe/verification and the durable confirmation record; (b) Taken Review on the confirmed pin — `storyReviewPublishedTaken.ts` still syncs through `reviewSyncFailure` and reads `refs/remotes/origin/<ref>`, `takenStoryClaim` reads `origin/<ref>`, and the `builtComparisons` key derives from `refs/remotes/origin` — with the offline cases adapted; (c) `fetchTip` onto `fetchGitTransport`, whose proof needs the whole live-tip path (execution checkout, live agent profile, story-branch mode, CI adapter) or an extracted directly testable unit, since every `ci-comparison-taken*` case injects endpoint facts; (d) the mounted two-tab and Taken Review journey with G1. Refinement should size these within the slice limit and may resplit the story.

### 1. List a Done Review's recorded landing choices at its confirmed trunk

Type: Behavior

Status: planned

Behavior: A Done open lists its recorded landing choices against the trunk revision it confirmed, not the legacy tracking ref, so a choice stays listed after origin moves past the last legacy sync. Retire the open's dead `syncFailure` guard in the completion memo and correct the `localBoundaries.ts` and `rememberedByKey.ts` headers.

Proof: Extend `story-review-shared-board-trunk.spec.ts` (or the recorded-landing spec it reaches) with origin advanced past the last legacy sync and a recorded landing, and observe `runs` lists it; show it fails on the prior code. Drop the never-synced case in `story-review-completed-last-sync.spec.ts` that the shared spec's cold case already proves, and narrow its offline reopen case to its distinct file-diff claim, naming the surviving cases. Replay `story-review-prior-landing`, `story-review-historical-choice`, `story-review-stored-runs` and the Done group.

### 2. Word a failed shared check's Review notice like the existing notices

Type: Behavior

Status: planned

Behavior: When the shared check fails or is unverified after a recorded confirmation, the Review notice uses the existing Review sync-notice wording for unreachable, refused, timed-out and unverified origin, without `gh` or internal category names.

Proof: Cover a timed-out, an authentication-refused and an unverified check after a recorded confirmation in the shared Done spec, asserting the visible notice text against the existing legacy notice wording; keep the Board's recovery wording unchanged.

### 3. Follow the same branch head in Board and Taken Review

Type: Behavior

Status: planned

Behavior: Given existing watchers, branch-only progress serves two Board tabs and a Taken Review from one verified result. An authorized branch outside the running check, or a fresh demand the check started too early to answer, waits for the next eligible generation on the original deadline. Revalidate the claim at the eligible result's trunk before using the branch. Keep prior state on a fetch race or failed required check, and distinguish a successful absence from those failures.

Proof: Use the shared HTTP/SSE routes and real Git to observe the Board branch head and the Review's head and local file result. Hold a generation without the Review's required ref and show the next check includes it while the timed-out request starts no later transfer of its own. Observe fresh versus already covered waiters, confirmed deletion, no cross-project reuse and no remote requests for file reads. Keep the Taken admission cases and the Board branch race and deletion cases above. Adapt the offline Review cases to hold the actual shared probe or transfer, preserving their original deadline, notice and no-extra-request outcomes with event-driven setup. Add the demand's optional exact required refs: `confirmOriginTrunk` probes and verifies them, the snapshot records their coverage apart from the recorded confirmation `branches` (which feed `formerlyWatched`), so the Board's watch set and exposure do not widen, and `SharedObservation.demand` waits out a result that lacks them. Resolve same-ref force-push by the existing comparison-admission rules, using a single observed pin throughout each open. Retire `fetchTip` in `takenStoryEndpoints.ts`, or move it onto `fetchGitTransport` with held-helper exit proof as plan 888 slices 1–2 did for the Review and named-target fetches.

### 4. Keep the chosen landing review tied to verified publication

Type: Behavior

Status: planned

Behavior: Open recorded and captured landings using the same confirmed trunk for publication containment, choices and selected pairs. A named saved file or result continues to use local Git under its existing exact comparison bounds. A later staged or unverified candidate grants no access.

Proof: Extend the existing `story-review-published-landing.spec.ts` surface with a shared confirmation and a conflicting staging or legacy ref. Replay recorded and captured landing choice, offline and refusal cases. Observe the selected file or result and zero remote requests, and keep the execution checkout absent where those cases require it.

### 5. Open published session comparisons on the verified snapshot

Type: Behavior

Status: planned

Behavior: A session open with a locally confirmed record reads it immediately. A session open requiring a sync joins the project check within its existing deadline. Use that result's exact trunk for the UUID, story and comparison bounds. A file read for a record beyond confirmation stays refused without contacting origin.

Proof: Replay `published-session-review.spec.ts` and the published-session request, listing and range cases reached by the consumer trace. Publish a session while a real check is held, then observe that Board and Review agree on its new pin and that the named Review file read makes zero remote requests.

### 6. Resume cold Review from the shared initial check

Type: Behavior

Status: planned

Behavior: Initial sync starts or joins the same project refresh and remains alive while history progresses even if its initiating tab departs. The exact verified target can answer the corresponding resume. An idle or failed attempt keeps the existing status and retry, and shutdown stops the owned transport. A Board with its shorter wait can leave while initial sync continues.

Proof: At the real endpoint, hold one initial transfer and observe both a Board caller and Review share it, retry after an idle failure, exact verified resume, and shutdown after all owned transport has closed. Run `review-initial-sync*.spec.ts`, `story-review-initial-sync.spec.ts` and the E2E cold Review journey. Give a cold direct Done open its existing never-synced window on the shared check, and make no legacy remote retry after the shared attempt reached origin (retrospective finding 2). Remove the `reviewOnly` ancestry bypass in `holdLaterTrunkTransfers`; drive the existing journey by arranging when history is published and held. Remove unused Review-specific remote sync and state writes after their last Review caller moves. Preserve legacy reads for upgrade continuity, and replay `authenticated-read-project-browse.spec.ts` to preserve its existing behavior before the separate Intent cutover.
