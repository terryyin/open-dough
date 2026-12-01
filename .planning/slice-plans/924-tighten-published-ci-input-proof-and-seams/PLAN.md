# Tighten published CI input proof and seams

**Identity:** SEED-435#tighten-published-ci-input-proof-and-seams

**Source:** [Tighten published CI input proof and seams](../../seeds/SEED-435-read-published-ci-inputs-from-local-git.md#tighten-published-ci-input-proof-and-seams),
a bounded retrospective correction of
[Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
(SEED-435#read-published-ci-inputs-from-local-git). That story ran under plan
905 (`f2f064956:.planning/slice-plans/905-read-published-ci-inputs-from-local-git/PLAN.md`;
see its Delivered notes and Story obligations G1–G3). The reviewed commits
were `514e91cc6`, `90d9092a8`, `88923299c`, `9d2496005`, `62357ebf1`,
`71e9fb37e`, `198b507da`, `c4bf50939`, `29a35c7de` and `f2f064956`.
`6ba009b2a` is a trunk merge and `bd57658d3` an unrelated test repair. The
execution retrospective verified the findings below against `f2f064956`.

## Goal and scope

A regression in the launch's fresh base judgment or its first-parent rule
fails a fast backend test. Review and CI comparison resolve a Taken story's
claim and branch tip by one rule. As a result, Review reports a branch it
could not verify as unverified, as comparison already does, instead of as
deleted. The comparison source and launch acceptance seams can no longer
silently lose the shared snapshot or the shared refresh.

Out of scope, each handled elsewhere by wrap-up:

- Moving plan 905's five new Playwright backend specs to Vitest. This folds
  into SEED-413#retire-legacy-dashboard-backend-runner.
- Whether the automatic start may proceed on a Git-unread base. This is a
  human product decision.
- The checkout-bound readers `completedCiFollowUps` and
  `landedCiResolution.ts:164`. These are product advice.
- The double base judgment in the automatic start. No correction is needed.
- The `followUpAdmission.ts:87` `new ProjectRefresh()` default. It predates
  the reviewed commits (`61fc808ac`) and is outside the launch acceptance path
  this correction changes.

## Current findings

1. **Proof gap (slice 1).** The second half of
   `e2e/launches/agent-launch-base-ci-recheck.spec.ts:126-176` ("…then the
   confirmation recheck judges fresh Git") cannot fail when the recheck
   reuses the cached unread answer. "Continue without CI result" confirms
   `{revision: "unavailable", state: "unread"}` (`unread()` in
   `baseCiNearest.ts:95-104`), and `baseCiStartAnswer`
   (`baseCiStartGate.ts:74-79`) starts on any matching unread. CI still passes
   after recovery, so a fresh recheck and a stale one both start. Likewise
   `e2e/launches/agent-launch-base-ci-merged-side.spec.ts` runs a whole
   browser journey to check one judgment that `judgeLaunchBase` returns.
2. **Duplicated, already-diverged rule (slice 2).** Two places each implement
   "claim at the pin, require an uncovered branch, re-read the claim if trunk
   moved": `storyComparisonEndpoints.ts:57-81` and
   `storyReviewPublishedTaken.ts:52-91`. Comparison separates uncovered
   (`undefined`) from absent (`null`). Review folds both into "is not
   published on origin" (`storyReviewPublishedTaken.ts:89-94`). The story's
   key example says "A failed check cannot establish that the branch is
   gone."
3. **Interface residue (slice 3).** `StoryCiComparisonSource.publishedEndpoints`
   and `takenEndpoints` (`storyCiComparisonSource.ts:45-52, 89-102`) make a
   Taken read follow Done through a synthetic "has published completion
   evidence" state. `trunkHead` is a mutable getter that stays `""` until
   endpoints resolve (`:74-87, 122-125`). Its readers
   (`intentCiComparisonResolve.ts:123, 145`) depend on call order.
4. **Silent sharing loss (slice 4).** Five parameters default to
   `refresh = new ProjectRefresh()`: `agentLaunchAccept.ts:46`,
   `automaticStartAfterReport.ts:24` and `launchPreAcceptance.ts:162, 179,
   216`. A new production caller that omits the refresh silently gets a
   private check and loses the server's shared freshness and reuse.
5. **Dead residue (slices 1 and 2).** The comment at `baseCiNearest.ts:35-37`
   still describes GitHub's `404` history listing as a source of
   `unpublished`, but that path was deleted. `takenStoryEndpoints.ts:139`
   re-exports `notLandedYet`, which no module imports from there.
6. **Duplicated proof (slice 5).** The case at
   `ci-prior-build-revision-order.spec.ts:73` ("Review orders the retained
   history with the execution checkout absent and origin offline") duplicates
   the mounted `ci-history-mounted-review.spec.ts` case. Plan 905 slice 8
   recorded that the mounted case fails without Review in the dispatch. The
   cases at `:60` and `:94` stay.

## Preserved promises and constraints

- Every promise and key example of
  [SEED-435#read-published-ci-inputs-from-local-git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
  and plan 905's proof map holds. In particular:
  - A reused, failed or unrecorded check never passes a new launch's base.
  - A non-pass keeps the developer confirmation, and Continue rechecks fresh.
  - Comparison resolves Done precedence, claim and tip at one answering
    snapshot.
  - A confirmed deleted branch and an unverifiable one have distinct
    explanations.
- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  says published progress is authoritative on origin and observations stay
  tied to the revision they measured.
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  calls for delivered increments with external proof.
- North Star topics:
  - [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
    Slices 2 and 4 keep every launch and Taken read on the server's one
    refresh. "Actions that need current state require a successful fresh
    check" is the rule slice 1 proves.
  - [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
    The new cases call `baseCiStartAnswer`, `judgeLaunchBase` and the shared
    Taken resolver directly with typed inputs. They add no test-support
    wrapper. The CI adapter settings are written with MakeMe.
  - [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
    The new proof is plain Vitest, and two E2E cases leave `e2e/`.
- [AGENTS.md](../../../AGENTS.md) test rules:
  - Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md)
    before any test edit, and
    [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
    for the remaining E2E edits.
  - Never use `test.slow()`, and keep default timeouts.
  - Follow the
    [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
    and carry it by link into every delegation and repair.
  - A delegated focused command starts with
    `npm run --silent lint -- --authored &&`.
- File size limit is 250 lines, and an oversize file needs a cohesive
  redesign. `agentLaunches.ts` is at 250 and must not grow. Current sizes:
  `storyComparisonEndpoints.ts` 143, `storyReviewPublishedTaken.ts` 159,
  `storyCiComparisonSource.ts` 166, `launchPreAcceptance.ts` 225,
  `takenStoryEndpoints.ts` 139,
  `story-review-taken-unwatched-branch.spec.ts` 104,
  `board-confirmation.spec.ts` 127.

## Current decisions

- **Slice 1 test home.** The launch-base cases go in a new Vitest spec,
  `dashboard/backend-tests/review/launch-base-fresh-git.spec.ts`. It sits
  beside `board-confirmation.spec.ts`, whose unrecorded-confirmation case
  stays where it is, and reuses `opened` from `verifiedOriginTrunkCase.ts`.
  The base is judged by a command `ciAdapter` written into the fixture
  checkout's `.planning/open-dough.json`, so no `gh` or network call takes
  part. The shared refresh is built with `new ProjectRefresh({ reuseMs: () =>
  60_000 })` and closed after the case. The E2E file keeps its two
  confirmed-failure cases. Its reused-origin describe block and the whole
  merged-side E2E spec are deleted.
  `agent-launch-base-ci-unread.spec.ts` keeps the browser proof that
  "Continue without CI result" starts work.
- **Slice 2 shared rule.** Comparison and Review resolve "Taken claim and
  tip at one answering snapshot" through one function. It takes:
  - the first pin: trunk and `head(branch)`;
  - a claim reader at a trunk (comparison supplies one that tries Done
    first);
  - a way to ask the same refresh again with the claimed branch required.

  It returns the claim read at the answering trunk and that snapshot's tip:
  a SHA, `null` for a confirmed absence, or undefined when unverified.
  Review keeps its own pin kinds (`takenPin`: verified, recorded with
  `syncFailure`, last sync) and its file-read path. Each outcome uses one
  wording on both surfaces:
  - confirmed absence: "The recorded story branch X is no longer published
    on origin."
  - unverified: "The published head of the recorded story branch X could not
    be verified."
  - With a Review `syncFailure`, the existing `failedSyncExplanation` still
    applies.
- **Slice 3 endpoints read.** Replace `publishedEndpoints`, `takenEndpoints`
  and `trunkHead` with one `endpoints(identity)`. It returns the existing
  phase-tagged `ComparisonEndpoints` with the trunk it was read at.
  `performDoneComparison`, `performSelectedComparison` and the Taken resolve
  switch on `phase` and take the trunk ceiling from that answer. Test fakes
  (`backend-tests/support/storyCiComparisonEvidence.ts`,
  `comparisonMemory.ts`) answer the same shape. The memory specs' `reads.taken`
  counts become endpoint reads that answered `taken`.
- **Slice 4 refresh ownership.** `AgentLaunches` keeps its constructor
  default as the one owner. The production server passes the shared instance
  (`launchBoundary.ts:120`). Every parameter below it requires `refresh`.
  Test callers pass a refresh they close after the case. Where one support
  module already makes the call, it passes the refresh. Do not inline a
  shared helper into many cases.

## Decisive premises

Observed in this execution checkout at `f2f064956` on 1 December 2026, with
Node 24.21.0. Every scratch file and edit was reverted, and `git status` was
clean afterwards.

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: a Vitest case at the gate tells a fresh base judgment from a reused one, with a pass from a command adapter and no `gh`. | A scratch `dashboard/backend-tests/review/zz-scratch-launch-fresh.spec.ts` was run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- zz-scratch-launch-fresh.spec.ts`. It used `opened`, a fixture-checkout `ciAdapter` that passes at trunk, and `ProjectRefresh({ reuseMs: () => 60_000 })`. `judgeLaunchBase` answered `pass`. After the origin was renamed it answered unread "The published head of main could not be verified". The origin was then restored and the adapter now failed. `baseCiStartAnswer` with confirmation `{revision: "unavailable", state: "unread"}` answered `{kind: "base-ci", state: "failed", revision: <trunk>}`. Everything passed. **Discrimination:** with `fresh` scratched to `false` in `judgeLaunchBase`, the renamed-origin step received `state: "pass"` and failed. With `fresh` true only when `request.baseCi === undefined`, so that the confirmed recheck could reuse, the recheck step failed. |
| Slice 1: a Vitest case shows that a pass only on a merge's side parent cannot pass the base. | The same scratch spec, with origin `main` at a merge whose side parent alone carries the adapter pass. `judgeLaunchBase` answered unread with a reason that contains "No result of the selected check was found in the readable history". It passed. With `--first-parent` scratched to `--topo-order` in `firstParentHistory` (`baseCiRevisionGit.ts:51`), it received `state: "pass"` and failed. |
| Slice 2: Review reports an uncovered branch with no sync failure as deleted. | The scratch `dashboard/backend-tests/review/zz-scratch-review-uncovered.spec.ts` was run by the same runner. It used `publishedStory()` with `takenPin` wrapped by `vi.mock` so that a verified pin covers no branch and has no `syncFailure`. The open answered `{"kind":"unavailable","explanation":"The recorded story branch claude/story-a is not published on origin."}`. This was a proxy for the renamed-claim race. It applies because `publishedTakenReview` derives the explanation only from the pin's `head(target)` result and `syncFailure` (`storyReviewPublishedTaken.ts:83-94`). In the race, the second `takenPin` answers a verified pin that required only the former branch, so `pin.head(renamed)` is `coveredHead` → undefined with no `syncFailure`. That is the same input. The race route itself is the existing held upload-pack pattern in this spec's case at `:69`, and in `ci-comparison-mounted-taken-branch.spec.ts:195` with `publishEdit` on the profile. Both passed in plan 905's slice 7 delivery at `29a35c7de` and in its backend `review/` group run at `f2f064956`. |
| Slice 4: only test callers rely on the defaults. | The five defaults were scratched to `refresh: ProjectRefresh` and `npx tsc --build dashboard/tsconfig.json` was run. Its only errors (TS2554) were in 13 test files: `launches/ad-hoc-existing-changes-start`, `agent-launch-confirmed-continuation`, `agent-launch-continuation-interrupted`, `agent-launch-follow-up-cross-server`, `agent-launch-open-session-continue`, `agent-launch-own-record-continuation-race`, `agent-launch-uncertain-continuation`, `automatic-start-refusal-messages`, `execution-checkout-start-held`, `followUpAttemptIdentity.ts`, `refusedNotesFollowUp.ts` and `support/doneStoryStart.ts`. There were no server errors. |
| Slices 3 and 5: the affected groups pass at the base. | Retained: plan 905 slices 6 to 8 delivered with backend `intent/` and E2E `intent` groups passing. The last run was at `f2f064956` (slice 8 Delivered). No path these slices change has moved since. |

## Ordered slices

### 1. Prove the launch's fresh base judgment where it is made

Type: Structure (retrospective correction: test-suite weakness)
Status: done
Estimate: 12 active minutes

Structure: add `launch-base-fresh-git.spec.ts` with two cases.

- (a) A warm pass with origin unreachable makes `baseCiStartAnswer` ask
  unread. The confirmed-unread recheck after recovery then judges fresh Git
  and asks about the new failure instead of starting.
- (b) A pass only on a merged side parent makes `judgeLaunchBase` answer
  unread.

Then delete the reused-origin describe block from
`agent-launch-base-ci-recheck.spec.ts`, along with its now-unused imports and
header sentence. Delete `e2e/launches/agent-launch-base-ci-merged-side.spec.ts`.
Correct the stale `unpublished` comment at `baseCiNearest.ts:35-37`. Product
behavior is unchanged.

Proof: show each new case failing under the scratch edits named in the
premises: `fresh` false in `judgeLaunchBase`, fresh only without a
confirmation, and no `--first-parent`. Show it passing without them. Revert
the scratches. Then run:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:backend -- launch-base-fresh-git.spec.ts board-confirmation.spec.ts && \
  caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:e2e -- e2e/launches/agent-launch-base-ci-recheck.spec.ts e2e/launches/agent-launch-base-ci-unread.spec.ts e2e/launches/agent-launch-base-ci-completed-history.spec.ts
```

Delivered: the focused command passed at `b6733f9da` plus the slice's
changes. Each new case failed under its named scratch edit, and the other
case still passed. The settings use `makeMe.projectCiSettings`, and the
confirmed request uses a new `confirmingBaseCi` launch-request builder step. Learning: an
inline MakeMe `please()` passed as a `writeFileSync` argument crashed typed
ESLint's `no-floating-promises`; binding it to a `const` first avoids this.
The refactor pass was skipped because the change touches only the slice's
subject specs and one comment. The E2E adapter installer looks similar but
belongs to the browser harness, and the plan adds no test-support wrapper.

### 2. Resolve a Taken claim and its tip by one rule in Review and comparison

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: an off-watch Taken story branch is open in Review. The claim is
renamed to another branch while the required-branch check is held. Review
answers "The published head of the recorded story branch
codex/renamed-story could not be verified." and no longer says the branch is
not published. A confirmed deleted branch answers "…is no longer published
on origin." in both Review and comparison. Comparison's endpoints, Done
precedence and single-snapshot pairing are unchanged.

Extract the shared resolver into `takenStoryEndpoints.ts`, or into a sibling
if that file would pass 250 lines. Both `storyComparisonEndpoints.ts` and
`storyReviewPublishedTaken.ts` call it. Remove the unused `notLandedYet`
re-export.

Proof:

- Add the renamed-claim case to `story-review-taken-unwatched-branch.spec.ts`.
  Build it on that file's held upload-pack pattern and a published profile
  rename. Show it failing before the shared resolver is used, with the "is
  not published on origin" answer, and passing after.
- Update the confirmed-absence wording in
  `story-review-published-taken.spec.ts:65` and
  `story-review-taken-shared-boundaries.spec.ts:191`.
- Then run:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:backend -- backend-tests/review/ ci-comparison-mounted-taken-branch.spec.ts ci-comparison-taken-range.spec.ts ci-comparison-taken.spec.ts && \
  caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:e2e -- e2e/intent/intent-ci-comparison-taken.spec.ts e2e/intent/intent-ci-comparison-adapter-taken.spec.ts
```

Run the consumer trace with `--term 'is not published on origin'` and the
resolver's old symbols. Run every reader it lists, including E2E review
journeys that assert the Taken unavailable explanation.

Delivered: the new renamed-claim case in
`story-review-taken-unwatched-branch.spec.ts` failed before the shared
resolver with "…is not published on origin." and passes after. The focused
command, the frontend `intent-story-changes-no-locations.spec.ts` stub
wording and the dashboard typecheck pass. `takenClaimAndTip` and
`uncoveredTipExplanation` in `takenStoryEndpoints.ts` (217 lines) are the
one rule and wording both surfaces use. The resolver keeps two internal
casts: TypeScript 6.0.3 infers the wrong types at the Review call site
without them. The CI-history unread reason (`verifiedBranchHistory.ts:42`)
and the Board's branch wording keep their own wording because they are other
surfaces. `ci-comparison-mounted-taken-branch.spec.ts` still finds the agent
profile by a `/yui/i` file-name scan. That is optional test tidying that
needs the fixture to expose its agent.

### 3. Read comparison endpoints once, tagged by phase

Type: Structure (retrospective correction: interface residue)
Status: done
Estimate: 15 active minutes

Structure: `StoryCiComparisonSource` exposes `endpoints(identity)` in place
of `publishedEndpoints`, `takenEndpoints` and the `trunkHead` getter. The
Done, selected and Taken resolvers switch on `phase` and take the later-build
ceiling from the answer's `trunk`. The synthetic "has published completion
evidence" state is gone. The fakes and memory specs follow. Comparison
answers are unchanged.

Proof: `npx tsc --build dashboard/tsconfig.json`, then:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:backend -- backend-tests/intent/ && \
  caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:e2e -- e2e/intent/
```

The `intent/` groups hold every comparison reader, including the
trunk-finality ceiling journey (`intent-ci-comparison-trunk-finality.spec.ts`,
plan 905 G1), which reads the `trunkHead` replacement.

Delivered: the typecheck, the backend `intent/` group (352 tests) and the
whole E2E `intent/` group pass after the refactor. Earlier passes also
covered the review, frontend and Distribution readers the consumer trace
listed. Only Done facts now carry `trunk`, the ceiling for later builds.
The Taken answer has no trunk, and the `?? ""` fallback is gone. The
refactor removed the memory fake's `reads.taken` counter rather than
converting it: once there was a single read, the counter only repeated
`reads.endpoints` or the answer's phase. No expectation lost its meaning.

### 4. Require the shared refresh below the launch owner

Type: Structure (retrospective correction: silent sharing loss)
Status: done
Estimate: 12 active minutes

Structure: remove the five `new ProjectRefresh()` defaults and make
`refresh` required. The 13 test callers the premise lists pass a refresh they
close. `agentLaunches.ts` does not grow. Launch behavior is unchanged.

Proof: the typecheck above, then:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:backend -- backend-tests/launches/
```

Delivered: with the defaults removed, the typecheck refused 12 test files
and no server file. The premise row counts 13 but names 12. After the
callers were fixed, the typecheck and the backend `launches/` group (494
tests) pass. The refactor moved the now-required `refresh` ahead of each
defaulted parameter in `continueKeptAttempt`, `unconfirmedStart`,
`preAcceptanceAnswer` and `preContinuationAnswer`, so no caller passes
`undefined` to reach a default. The change in `agentLaunches.ts` swaps two
arguments and leaves it at 250 lines. Each test still creates its own
refresh: in 7 sites the close must follow the owner's drain in an existing
teardown, so a shared helper would split that order.

### 5. Keep one proof of Review-ordered retained history

Type: Structure (retrospective correction: duplicated proof)
Status: done
Estimate: 5 active minutes

Structure: delete the `:73` case from `ci-prior-build-revision-order.spec.ts`,
along with any helper only it used (such as `renameExecutionCheckout`).
Retained-history behavior is unchanged.

Proof:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:backend -- ci-prior-build-revision-order.spec.ts ci-history-mounted-review.spec.ts landed-ci-history-read-window.spec.ts
```

Delivered: the duplicate case is deleted. The mounted
`ci-history-mounted-review.spec.ts` case, which expects the same
`futureExcluded(selected)` order with no origin fetch or GitHub call, passed
in the focused run with the two kept cases and
`landed-ci-history-read-window.spec.ts`. `renameExecutionCheckout` stays
because six other files use it. The refactor pass was skipped: the change
only deletes one case and its import in the slice's subject spec.

## Proof ownership

| Promise or correction | Owner | Observable proof |
| --- | --- | --- |
| A reused pass cannot start a new launch while fresh Git is unverifiable | 1 | New gate case (a), shown to fail with `fresh` off |
| The confirmed recheck after Continue judges fresh Git | 1 | Case (a)'s recheck step, shown to fail when only the recheck reuses |
| A merged side parent's pass cannot pass the base | 1 | New case (b), shown to fail without `--first-parent` |
| Continue without CI result still starts in the browser | 1 | `agent-launch-base-ci-unread.spec.ts`, unchanged |
| An unrecorded confirmation cannot pass the base | 1 | `board-confirmation.spec.ts`, unchanged |
| Review says unverified, not deleted, for an uncovered claimed branch | 2 | New Review race case, shown to fail before the shared resolver |
| Comparison single-snapshot pairing and the deleted vs unverified explanations | 2 | `ci-comparison-mounted-taken-branch.spec.ts` cases, unchanged |
| Done precedence, exact endpoints and the later-build ceiling | 3 | Backend and E2E `intent/` groups |
| Launch acceptance, continuation and automatic start share the server's refresh | 4 | Typecheck refuses an omitted refresh; backend `launches/` group |
| Review-ordered retained history with checkout absent and origin offline | 5 | `ci-history-mounted-review.spec.ts`, unchanged |

## Plan concerns

Slice-plan refinement was not needed. Each slice owns one finding and one
proof loop. Slice 2 is the only Behavior slice. Its shared resolver is the one
rule both callers now use, not a new special case. No Structure slice
prepares beyond the correction it owns.

Slice 2's 15-minute estimate assumes two things. First, the Review race case
reuses the held upload-pack and profile-rename steps that the premises cite.
Second, the wording update touches only the two Review specs named. This
review found no remaining slice-specific concern.

## Local gate

Run each slice's focused check on a fully awake Mac on AC power under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)). Apply post-change
refactoring before each delivery. Slices 3 and 4 change shared seams, so
their focused checks are whole backend groups and, for slice 3, the E2E
`intent` group. Hosted CI runs the full groups.

## Execution complete

Product advice: no change. The correction closed findings 1–6 without
changing launch, Review or comparison behavior. The only visible change is
Review's wording, which now separates "could not be verified" from "no
longer published". The out-of-scope items remain where the plan's Goal and
scope routes them. One optional tidy-up remains:
`ci-comparison-mounted-taken-branch.spec.ts` still finds its agent profile
by a `/yui/i` file-name scan. That needs the fixture to expose its agent and
warrants no correction story.
