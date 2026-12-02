# Use Intent CI fixtures directly

**Identity:** SEED-353#use-intent-ci-fixtures-directly
**Source:** [Correction story](../../seeds/SEED-353-declarative-git-test-state.md#use-intent-ci-fixtures-directly)

## Findings and provenance

The retrospective for [Declare Intent CI repository histories through MakeMe](https://github.com/terryyin/open-dough/blob/a1033ab34b06050e962568898650fb65563243a9/.planning/slice-plans/939-declare-intent-ci-repository-histories/PLAN.md)
inspected the seven published increments. In `a1033ab34`,
`serveCollectedScopeStory` added a serving wrapper around the existing
summary comparison entry while also resolving three named ranges. Four
scoped browser cases go through both serving layers. In `18c42db46`,
`takenComparisonWorkspace` retained a pass-through to the shared workspace
path in two browser cases. These layers leave developers following extra
calls to understand the served comparison or locate the writable workspace.

## Current decisions

- Use the existing named summary history, endpoint data and provider serving
  entry. Put capture range facts with the named history. The scoped case
  still owns its proof choice and dates and calls the existing serving entry.
- Use the existing `startWorkspacePath` with the selected published branch
  name in the Taken cases. Keep the materializer as the owner of the path
  layout.
- Follow [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Vitest and E2E placement](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e),
  and [act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  keeps the revision facts direct. [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md#decision)
  calls for preserving the observations while reducing the serving paths.

## Decisive premises

At `a1033ab34`, the original plan's slices 2 and 7 retain strict Chromium
passes for the affected cases with private named origins. The final scope
gap case also passed with Git independently confirming its declared
completion base. The Actions and adapter Taken cases published from the
materializer's workspace path and observed the new SHA and request identities.
Those results establish the proof route and starting behavior for this
correction. Each slice reruns its proof after the wrapper is removed.

## Ordered slices

### 1. Serve collected scope comparisons at the existing entry

Type: Structure
Status: done
Estimate: 5–10 active minutes

Use the named summary and captured revision data to call
`serveSummaryComparisonStory` from the scoped cases. Remove the separate
`serveCollectedScopeStory` serving operation. Preserve live collection,
scope and file timing, the later unmeasured head, and the request and
recovery assertions. Keep the existing fallback for serving an origin that
the caller publishes during a case.

Proof: Run `intent-project-scope-timing-history.spec.ts`,
`intent-scope-collected-timing-history.spec.ts`,
`intent-scope-collected-file-timing-history.spec.ts` and
`intent-scope-collected-file-timing-gaps.spec.ts` on the ordinary E2E runner.
Trace any shared input changes and run the reached consumers. Check the in-use
serving entry and disappearance of the wrapper with a source search.

Accepted proof: `declaredSummaryComparisonCapturesIn` now holds the capture
ranges with the named history; the four scoped specs and the kept-history
reader in `projectScopeHistoryFixture.ts` call `serveSummaryComparisonStory`
directly. The four specs, the prior-build consumers
(`intent-ci-done-prior-build`, `intent-ci-done-prior-states`,
`intent-ci-prior-build-average`, `intent-scope-prior-build-states`) and
`intent-project-scope-timing-refresh` passed strictly on Chromium; the source
search finds no `serveCollectedScopeStory`.

### 2. Use the named Taken workspace path

Type: Structure
Status: done
Estimate: 5–10 active minutes

Have the Actions and adapter Taken cases use the existing materializer's
`startWorkspacePath` with the served branch name. Remove
`takenComparisonWorkspace`. Keep the actual subsequent push, the resulting
revision and the provider requests as independent observations.

Proof: Run `intent-ci-comparison-taken.spec.ts` and
`intent-ci-comparison-adapter-taken.spec.ts` on the ordinary E2E runner. Check
the shared path call and disappearance of the wrapper with a source search.

Accepted proof: both cases call `startWorkspacePath(origin.project,
setup.branch)`; the three Taken cases passed strictly on Chromium, the
dashboard typecheck and the mounted Taken-branch backend spec passed, and the
source search finds no `takenComparisonWorkspace`. Refactor pass skipped: the
change only removes the pass-through and calls the existing path owner.

## Local verification

Use the installed MakeMe and page-object selectors before test changes.
Start delegated checks with `npm run --silent lint -- --authored &&`, then
run the reached Chromium specs with `npm run --silent test:e2e --` and the
selected spec filters. Use the default timeout and run long gates on the
awake Mac on AC power under `caffeinate -s -i`. Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and [consumer trace](../../../Distribution/src/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).

## Plan concerns

No refinement pass was needed. Each slice removes one currently used wrapper
and has independent evidence at the existing caller boundary.

## Execution complete

Product advice: no change. The correction removes both serving and path
wrappers while keeping every observation; no product learning alters the
queue or near-future direction.
