# Retire inferred coverage residue

**Identity:** SEED-423#retire-inferred-coverage-residue

**Source:** [Retire inferred coverage residue](../../seeds/SEED-423-shrink-the-installed-distribution.md#retire-inferred-coverage-residue)

## Goal and scope

Remove the redundant adapter planning-skip journey, stale explanations of
inferred coverage, and the observer's obsolete coverage result wrapper. The
maintainer has one current set of comparison checks and one internal event shape
to follow. Preserve the comparison and observer outcomes delivered by
[Report a missing exact run without inferring coverage](https://github.com/terryyin/open-dough/blob/0b4c8353d05f59078ec20b68c7e000c11367345d/.planning/seeds/SEED-423-shrink-the-installed-distribution.md#report-a-missing-exact-run-without-inferring-coverage)
(plan 953, `424d553` through `492d4f0`). Its retrospective found this
cleanup at `492d4f0` with no product defect. Retirement of the legacy
`not_required` reader and `skipWithoutProviderEvidence` waits for a
release that no longer encounters those records.

## Key examples and proof ownership

| Example and observable result | Owner and maintained observation |
| --- | --- |
| A planning-only landing has no exact run and an ancestor has timing. The comparison shows `No build at` and an em dash for Landed and uses Branch. Either refresh route can then show the queued and measured exact run. | Slice 1. Both refresh routes in `intent-ci-comparison-missing-run.spec.ts` and the complete missing slot in `ci-comparison-selection.spec.ts`. `ci-comparison-exact-landing.spec.ts` rejects ancestor and later trunk substitution for an unexplained landing. `ci-comparison-finality-no-run.spec.ts` covers finality and refresh. |
| An adapter project opens a story comparison. Its attempts, jobs and proof come from the adapter, with zero GitHub Actions requests. An unbuilt adapter landing appears as a gap in the CI history. | Slice 1. The adapter discovery, jobs, proof and `actions-*` call assertions in `intent-ci-comparison-adapter.spec.ts` and the No build row for landing S in `intent-ci-wall-time-history-adapter.spec.ts`. |
| A provider reports a skipped run. The equivalent build can supply timing and the skip retains its own run identity. Collection can re-observe an older entry recorded without that provider evidence. | Slice 2. Equivalent wall time in `intent-ci-comparison-skipped-landed.spec.ts` and the provenance history journey. The legacy-skips backend spec asserts retained `skippedRun`, re-observation and stability on the next pass. The history gaps spec distinguishes measured equivalents from final gaps. |
| The mailbox polls without an exact attempt. The revision stays undiscovered, an overdue discovery produces one advisory, and declared integrated-state completion remains independently observable. Older `not_required` records are read as undiscovered. | Slice 3. The mailbox/watch journeys cover missing exact runs, the emitted advisory and legacy stop reports. The integrated-state journey checks the accepted revision and the distinct validated descendant. |

## Current decisions

- Keep the existing provider-independent result selection. Both providers go
  through `lookupResultBuild` and `landedWithoutVerdictSlot`. An adapter
  looks up attempts by exact SHA and its attempt contract has no skipped
  outcome. `requestedRevisionCiStatus` admits an equivalent only after
  evidence of a provider skip. Keep the existing adapter browser assertions
  and the shared fixture used by the missing-run and provider-skipped journeys.
- The observer's only production coverage producer is connected through
  `runMailboxWorker` in `ci-mailbox-operations.mjs`. Keep the existing
  events array through that connection and the empty-array default for
  standalone watchers. Preserve mailbox writes, event order and held-error
  handling. The other callers of `observeRevisionCoverage` use its record
  writes. The injected watcher caller in `ci-client-configuration.test.mjs`
  already returns an array.
- [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them)
  and [Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
  keep comparison evidence tied to the observed revisions. Retain the
  distinction between a missing exact run and a provider-reported skip.
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#decision)
  and the North Star topics
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  support retaining the observed behavior at its existing test boundaries.
  The focused backend cases exercise the same comparison and collection
  rules as the browser journeys. Reuse them and the existing fixture seams.

## Slices

### 1. Retire the duplicate adapter planning-skip journey

Type: Structure
Status: done
Estimate: 5–10 active minutes

Delete `e2e/intent/intent-ci-comparison-adapter-planning-skip.spec.ts` and
remove the reference to it in `intent-ci-comparison-adapter.spec.ts`.
Keep `storyCiComparisonSkippedLandingFixture.ts`, which the surviving
missing-run, skipped landing and other comparisons import. Search tracked
product files and runner selectors for the retired spec's stem and verify
that none still selects or cites it.

Proof: Run Browser and Backend below. The proof map identifies the surviving
observations. The browser selector also covers the provider-skip control
with the same repository fixture.

Result: Browser passed 5 cases in 42.3 s and Backend passed 19. No tracked
file or runner selector names `adapter-planning-skip`.

### 2. Describe the current comparison and landed-history rules

Type: Structure
Status: done
Estimate: 5–10 active minutes

Update the comments in `dashboard/server/landedCiCollectionLanding.ts`
and `dashboard/server/exactSkippedEquivalent.ts` to describe pending
and legacy re-observation and provider-reported skip timing. Remove the
retired adapter-equivalent citation from the headers of
`landed-ci-history-gaps.spec.ts`, `intent-ci-wall-time-history-adapter.spec.ts`
and `intent-ci-wall-time-history-provenance.spec.ts`. Leave the test
bodies and production logic as they are.

Proof: Run Backend and Provenance below. Reuse Browser's adapter-history
observation because this slice only edits its heading comment. Check the
diff for comment-only edits and verify the descriptions against the
provider-skip gate and the collection reread condition.

Result: Backend passed 19 cases and Provenance passed 1. The diff is
comment-only. The refactor pass also dated the legacy inference wording in
`landedCiProviderSkip.ts` to an earlier release.

### 3. Carry one coverage result shape through the observer

Type: Structure
Status: done
Estimate: 5–10 active minutes

Return the event array from `observeRevisionCoverage` and iterate that
array in `watchCiExecution`. Preserve the observer's existing order of
failure, coverage and incomplete events and the held polling behavior.

Proof: Run Observer below. The discovery-delay test checks the event
published into the mailbox by the real worker. Exact-run, stop,
integrated-state and held-acquisition cases check the other preserved
outcomes. Run the dashboard typecheck for cross-boundary imports.

Result: Observer and the typecheck passed. The `ci-mailbox-*` and
`ci-command-adapter*` tests also passed with the array-returning stub.

## Execution complete

Product advice: no change. The comparison and observer outcomes stay as plan
953 delivered them. Retiring the legacy `not_required` reader and
`skipWithoutProviderEvidence` remains gated on a release that no longer
encounters those records.

## Local verification

Use a fully awake Mac on AC power (`pmset -g batt` should say `AC Power`)
and run long checks under `caffeinate -s -i`. Use Bash 5 first on `PATH`.
Follow the [test instructions](../../../AGENTS.md#test-automation) and
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply the selected MakeMe and page-object conventions before editing
test sources.

**Browser**

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line intent-ci-comparison-adapter.spec.ts intent-ci-comparison-missing-run.spec.ts intent-ci-comparison-skipped-landed.spec.ts intent-ci-wall-time-history-adapter.spec.ts
```

**Backend**

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 ci-comparison-selection.spec.ts ci-comparison-finality-no-run.spec.ts ci-comparison-exact-landing.spec.ts landed-ci-history-gaps.spec.ts landed-ci-history-legacy-skips.spec.ts
```

**Provenance**

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line intent-ci-wall-time-history-provenance.spec.ts
```

**Observer**

```sh
npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/watch-ci-*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-revision-coverage*.test.mjs Distribution/tests/skills/dough-execute-plan/ci-client-configuration.test.mjs Distribution/tests/skills/dough-execute-plan/ci-integrated-state-{journey,failed-basis,replaced-basis,custom,stop}.test.mjs Distribution/tests/skills/dough-story-wrap-up/trunk-closure-observer-selection.test.mjs && caffeinate -s -i npm run --silent typecheck:dashboard
```

## Preparation observations

Measured on December 3, 2026 at `7c9ab67f3` in this preparation's
worktree on macOS, Node 24.21.0, AC power, with one browser or backend worker.

| Decisive premise | Consuming operation and result |
| --- | --- |
| The planning-skip spec can be retired while the surviving checks still exercise the comparison and adapter dispatch. | With only the retired file temporarily removed, Browser passed five cases in 40.9 seconds. The adapter comparison asserted zero `actions-*` requests and adapter jobs and proof. The two refresh cases rendered the missing slot and recovered it. The adapter history rendered the unbuilt landing as a gap. |
| The shared comparison proof distinguishes missing evidence from an equivalent build. | Temporarily allowed `no-build` through the provider-skip branch in `landedWithoutVerdictSlot`. `caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 ci-comparison-selection.spec.ts --grep "a docs-only landing without its own run reports the missing run"` failed when the Landed slot returned ancestor run 2 as `equivalent`. After restoration, Backend passed 19 cases across five files, including provider-reported skip selection and legacy re-observation. |
| History presents provider-reported skip equivalents with their actual build provenance. | Provenance passed its browser case in 17.2 seconds. The chart counts one build for the exact landing and its two provider-skipped refinements, and the evidence list shows the timed equivalent whose proof summary is absent. |
| The array can pass through the real watcher and its callers without the wrapper. | Temporarily returned the array and consumed it directly. Observer exited 0 under Bash 5, including the dashboard typecheck. After restoration, dropping only `CI_DISCOVERY_DELAYED` at the watcher emission point made the mailbox's `ci-revision-coverage-discovery-delay.test.mjs` fail with an empty event list where it expected the overdue revisions. `caffeinate -s -i bash scripts/test.sh Distribution/tests/skills/dough-execute-plan/ci-revision-coverage-discovery-delay.test.mjs` passed after restoring the watcher. |

Slice-plan refinement split the former second slice at its independent comment
and observer proof loops. The three Structure slices each fit the active-time
limit. No remaining slice-specific concern was identified for these boundaries.
