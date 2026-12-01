# Resolve CI follow-ups and Landed collection at the verified trunk

**Identity:** SEED-435#resolve-ci-follow-ups-and-landed-collection-at-verified-trunk

**Source:** [SEED-435 story](../../seeds/SEED-435-read-published-ci-inputs-from-local-git.md#resolve-ci-follow-ups-and-landed-collection-at-verified-trunk)

## Goal and scope

Completed CI follow-up cards and detail use the published Done endpoints at
a verified trunk even when the execution checkout has gone. A Landed
collection pass uses a verified trunk as the ceiling for later builds and
reads the Git evidence for selection in Review. Intent and collection select
the same later attempt for the same landing, pin, and CI evidence. A failed
origin check leaves a follow-up with retained candidates retryable and a new
Landed judgment pending for a read. A subsequent successful check can
resolve both.

Settings and adapter commands remain in the configured execution checkout.
Keep provider selection, request shapes, exact attempt identity, collection
cadence, repeat admission and observation, receipt ordering, the measured
window, and retained finality. Reading follow-ups still spends no allowance
and acquires no CI. The scope covers new Git-dependent judgments. Retained
proof and timing backfill for already selected attempts continues on its
existing terms. This plan carries no change to automatic-start admission,
Intent comparison behavior, or live card delivery.

## Architecture and existing owners

[ADR 0008 — Project Dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
makes origin authoritative for published facts. Keep machine-local receipt,
ledger and provider settings at their existing owners.
[ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
calls for one published Git responsibility and direct mapping to its
consumers.

Relevant [North Star topics](../../NORTH-STAR.md):

- **Share one refresh for published Dashboard Git reads.** Use the
  `ProjectRefresh` already created by `localBoundaries()`. Retain existing
  refresh reuse, time bounds, failure and abort semantics. Read at the
  literal answering revision.
- **Make production code directly testable instead of growing test support.**
  Exercise the typed boundary and collection owners with a real fixture
  origin and controlled provider evidence. Add no test-support wrappers.
- **Plain Vitest for unit tests; Playwright only for E2E.** Add proof in Node
  Vitest. Existing Playwright coverage may guard preserved mounted behavior
  while its migration proceeds.

| Responsibility | Reuse or change |
| --- | --- |
| Verified trunk, local Git | Reuse `verifiedSnapshot` and `localRecordGitCall`, as the Intent comparison does. Each follow-up request and each pass that needs to judge a landing keeps one answering pin. Pass the server's existing refresh through the local JSON and agent launch mounts. |
| Done endpoint facts | Reuse `publishedStoryEndpoints` at the pin and keep the current ledger match by project, identity, target and exact Trunk Mode completion or Story Branch Mode merge. Remove the retired checkout-fetch helper when its last consumer moves. Keep the independent adapter root check. |
| Build selection | Reuse `lookupContext` with distinct settings and Git inputs, and keep `comparisonBuildSource`, the shared Landed lookup, and finality. Use the same literal pin for the lookup and the later-run wait check. Keep the already pinned receipt revisions and recorded order as local history evidence. |
| Follow-up acquisition failure | Let the local JSON adapter use its retryable 503 path for an unread trunk or unread relevant endpoints. The browser keeps the last confirmed cards on error. Keep an answered empty result for an empty eligible set and the existing 404 for a detail whose landing does not match verified Done evidence. |
| Independent work | The [CI input proof correction](../924-tighten-published-ci-input-proof-and-seams/PLAN.md) may reshape comparison endpoints. The [live follow-up plan](../927-see-ci-follow-up-status-change-live/PLAN.md) consumes the same card answer. Reconcile the current entry points when taking this work. The current comparison and card boundaries suffice for execution. |

## Decisive premises and preparation observations

Observed on 2026-12-01 at `c0762a1a9` in the owned worktree, using Node
24.21.0 and the lockfile's Vitest 5.1.2 after `npm ci --no-audit --no-fund`.
All scratch test edits were reverted before recording preparation.

| Consuming operation | Observation and result |
| --- | --- |
| Follow-up list and detail select the exact saved Done landing. | Command A passed both existing follow-up cases, including the same-identity decoy and the exact detail workflow and attempts. Scratch with the first fixture's integration directory renamed returned `cards: []` instead of the known card. Scratch with origin unavailable resolved an empty list where a retryable 503 was expected. |
| Review can supply the current Done merge and the later-build ceiling independently of checkout Git. | Command B ran a scratch test using the same published fixture and its routed bare origin. After removing the execution checkout, `verifiedSnapshot` answered the exact later SHA, `publishedStoryEndpoints` found the exact Story Branch Mode landing merge in Review, and `comparisonHistory.laterTrunk` returned the later SHA. With reuse set to zero and origin then disconnected, the snapshot was unavailable while the previously fetched ancestry remained locally readable. This exercises the existing Git operations the slices bind. |
| A stale tracking ref changes the Landed history answer, and offline origin alone currently does not hold the judgment. | Command A passed the unmodified cancelled-landing case. A scratch rewind of only the execution checkout's `origin/main` to the cancelled landing produced a scoped gap instead of `run/304/1` from the later revision. With the ref current but origin disconnected, the old collector retained a build where `pending/read` was expected. Both runs used the real pass and history reader. |
| A shared refresh can retain an exact verified trunk for concurrent consumers. | Command C ran the Node Vitest routed-origin tests. They observed one initial trunk advertisement and transfer where required, coalesced demands and reuse, followed by a distinct fresh observation, with exact confirmation and no transfer where the objects were already kept. Slice 4 proves that the new mounts actually share this owner with Intent. |

```sh
# A: existing baselines, then the checkout/ref/origin scratch variants
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/intent/landed-ci-follow-up-reading.spec.ts dashboard/backend-tests/intent/landed-ci-scope-later-build.spec.ts
# B: routed-origin scratch observation in the follow-up spec
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/intent/landed-ci-follow-up-reading.spec.ts
# C: shared observation and local transport
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/review/shared-origin-trunk-required-branch.spec.ts
```

## Ordered slices

### 1. Prepare the repeat evidence fixture for the shared Git inputs

Type: Structure
Status: done
Proof: adapter repeat specs keep their exact original, reference samples,
repeat identity and outcomes, including missing proof and wrong-attempt
rejections.

`dashboard/backend-tests/intent/landedCiAdapterRepeatEvidence.ts` is 337
lines and calls both production inputs that will change. Move the original
attempt, predecessor attempt and proof-summary data construction to a
colocated MakeMe-backed data module. Keep provider operations, setup and
collection in the fixture and keep the three adapter-repeat specs'
observations intact. Bring both files within the size limit. This gives slice
2 a bounded fixture edit and leaves slice 4 the same shared owner to update.

Delivered: data moved to `landedCiAdapterRepeatData.ts` (128 lines) using the
existing `aCiAdapterAttempt`, `aCiProofSummary`, `aLaunchLanding`,
`aKeptBuild` and `aLandedCiHistory` builders; the fixture is 233 lines and
re-exports `RepeatChanges`. Proof: the three adapter-repeat specs (31 tests)
and the `landed-ci` backend family (41 files, 90 tests) passed unchanged.

### 2. Read the exact completed follow-up when the checkout is gone

Type: Behavior
Status: done
Proof: follow-up cards and detail survive checkout removal at the mounted
project-configuration boundary. Failed verification is retryable and a
verified wrong-revision detail is 404.

Bind the mounted refresh through `projectConfigurationBoundary.ts` to the
typed card and detail handlers. After filtering retained candidates, use one
snapshot and pass its trunk into the published endpoint read for each
candidate identity. Share candidate selection between list and detail, with
detail limiting the candidates to its requested identity and revision.
Preserve saved summaries, frozen timing references, exclusions and workflow
identity, and avoid CI provider requests. Remove `checkoutStoryEndpoints`
with the last call. Route existing repeat tests through the fixture origin
where they exercise completion selection. Use the existing card client's
failed-read behavior to preserve confirmed cards.

Delivered: `installProjectConfigurationMiddleware(refresh)` takes the shared
refresh from `localBoundaries()`; `completedFollowUps` verifies one trunk and
reads `publishedStoryEndpoints` in Review, throwing `UnreadFollowUpEvidence`
(503) when unread. `checkoutRootProblem` moved to `executionCheckout.ts`.
Proof: `landed-ci-follow-up-checkout-gone.spec.ts` through the mounted handler
(two identities, one `ls-remote`, zero checkout fetches, 404 decoy, 503 then
recovery) plus the `landed-ci` and `project-configuration` families,
`story-review-state-admission`, `serving-modes` and `ci-comparison-git-root`.
Learning: test agent names come from the fixed list in
`product-backlog-agent-profile.mjs`; tests reach a refresh via `caseRefresh()`
in `backend-tests/support/fixtureProject.ts`.

### 3. Give the Landed pass an explicit trunk input

Type: Structure
Status: done
Proof: the current Landed scope, exact/equivalent/later selection, pending
states, timing backfill, abort and retained-window cases remain green.

Have the pass supply the trunk reader to `landingResolution` and feed one
answer to both later-build operations. Keep the current checkout tracking
ref binding for this slice. Supply fixture pins at the existing pass setup
and remove the synthetic ref translation from
`dashboard/backend-tests/support/landedCiPassInputs.ts` (244 lines).
Keep retained-attempt timing and proof on its existing read path. Where
`landedCiCollection.ts` (244 lines) needs room for the shared refresh, move
the automatic CI follow-up pass to its own production module, preserving its
call after Landed collection and its existing production-only gate. This
exposes the acquisition boundary slice 4 replaces.

Delivered: `landingResolution(landing, trunk, read, now)` reads one
`TrunkRead` answer per judgment for both the Landed lookup and the later-run
wait; `collectLandedCiPass` takes optional `trunk`, defaulting to
`trackingTrunk(source)` (`origin/<ref>`), so the existing pass specs needed no
edits. `landedCiPassInputs.ts` supplies the fixture pin directly. The follow-up
pass did not need to move. Proof: typecheck and the `landed-ci` family plus
`ci-comparison-finality-later-judgment` (43 files, 92 tests). Slice 4 supplies
the verified trunk from `collectProjectLandedCi` and decides whether `trunk`
stays optional.

### 4. Collect later-build evidence at the verified trunk

Type: Behavior
Status: done
Proof: with a stale checkout ref, Landed history and a fresh Intent
comparison at the same verified trunk identify the same later revision and
run attempt. With origin unavailable, an unresolved landing stays pending
for a read and resolves on a later pass after recovery.

Bind the agent-launch boundary's existing refresh in the project collection
pass and memoize its verified trunk when the first new judgment needs it.
Back new selection's ancestry, workflow-at-revision, diffs and subjects with
local-only Git in Review. Leave settings, adapter commands, runs, jobs and
proof readers at their current provider boundaries. A failed check supplies
no new selection and starts no provider read for that judgment. The check
uses the pass stop signal and a bounded wait. Preserve background retry,
receipt order and retained backfill. A pass that only uses retained evidence
needs no new trunk check. Remove the temporary tracking-ref binding in
slice 3.

Delivered: `passTrunk` in `landedCiPassRead.ts` checks `verifiedSnapshot`
through the shared refresh once per pass when a judgment first needs it;
`passRead` reads selection Git in Review via `localRecordGitCall`; the refresh
reaches `collectProjectLandedCi` through `launchBoundary.ts` and
`machineLifecycle(refresh)`; the automatic follow-up pass moved to
`landedCiFollowUpPass.ts`; `trackingTrunk` is gone and `trunk` is required.
Direct pass specs share `collectCheckoutLandedCiPass` in
`backend-tests/support/landedCiCheckoutPass.ts`, the one place the tracking
ref stands in for the trunk. Proof: `landed-ci-verified-trunk-later-build.spec.ts`
(rewound ref still selects `run/304/1`, one `ls-remote`, no checkout fetch;
Intent comparison agrees at the same pin; offline origin leaves `pending/read`
with no provider read, later pass recovers), the `landed-ci` and
`ci-comparison` families (79 files, 209 tests) and the reached suites (205
files, 732 tests). The Intent side uses the existing `storyCiComparisonEvidence`
provider and history seam with a real verified trunk head. Learning: a
fixture's trunk verifies only when it publishes a backlog.
Follow-up for wrap-up: `landed-ci-proof-adapter-units.spec.ts` writes its
backlog `taken` entry and href by hand because `takingStories` cannot accept
the base's files from `withBaseBeforeEveryLaunch`.

## Execution complete

Product advice: no change. Completed follow-ups and Landed collection now
read at one verified trunk as the story promised; the delivered behavior
supports the current queue without reprioritization. Process review is
deferred into wrap-up with its Intent Coverage check, because the execution
relocated and consolidated existing landed-ci tests.

## Outside-in proof and local gates

| Promise | Owner | Check |
| --- | --- | --- |
| Saved exact follow-up remains readable without the checkout, and failure stays retryable | 2 | Add a colocated Node Vitest case through the mounted local JSON handler, using the existing follow-up data, a routed origin, a saved candidate and a same-identity decoy. Check both list and detail with checkout absent. After a confirmed read, disable reuse in the fixture, disconnect origin, assert retryable responses, then recover. Add a second eligible identity to the list when observing Git requests, and check that both are read at the same pin with one shared origin check and zero execution-checkout fetches. |
| Later result agrees across collection and Intent, and a failed check can recover | 4 | Exercise `collectProjectLandedCi`, the persisted history read, and the production Intent comparison read in Node Vitest with one refresh, a routed origin, named cancelled and later attempts, a rewound checkout tracking ref, and an Actions substitute. Check revision and attempt in both projections. Count the shared origin check and provider calls. Disconnect origin with a locally readable pin and show the pending/read observation and recovery, with no provider read for the failed new judgment. |
| Existing provider and retention behavior | 1–4 | Backend `landed-ci` cases cover Actions/adapter identity and proof, repetitions, once-per-revision listing, pending and retained observations, timing measures and the window. Keep `project-configuration` and `ci-comparison` checks on the slices that touch their mounts or shared Git boundary. |

Before each slice, apply [executable proof ownership](../../../.agents/skills/dough-story-refinement/references/executable-proof.md)
and the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Trace the current callers of `followUpAnswer`, `answerCiFollowUp`,
`collectProjectLandedCi`, `passRead` and `collectLandedCiPass`, including the
provider fixtures. Select MakeMe and page-object rules for the actual
changed test paths under [AGENTS.md](../../../AGENTS.md). The new Node
Vitest paths use MakeMe. Use the default test timeout.

Run long local gates on a fully awake Mac on AC under `caffeinate -s -i`.
Run authored lint before the focused backend runner, then Dashboard
typecheck when a shared input changes. Select `landed-ci` for all slices,
add `project-configuration` for slice 2 and `ci-comparison` for slice 4.
The broad Landed family is needed because both provider routes, pending
retry and the retention window call the changed acquisition boundary.
Hosted CI runs the configured complete groups.

## Plan concerns

Slice-plan refinement was unnecessary. The two Behavior slices own
independent outcomes and proof loops. Each Structure slice immediately
prepares the next Behavior and preserves the existing observations. The
same verified pin and local Git owners cover all examples. No remaining
slice-specific concern was identified.

## Wrap-up

Check the current published Dashboard Git readers and active stories
against the shared refresh North Star topic. Retire its heading and repair
references if its direction is realized and no active story still needs it.
