# Diagnosis: Project Intent file list

Slice 1 of SEED-416#review-the-current-scope-from-the-toolbar reached its limit while this failure's cause was unconfirmed. Parked attempt-owned changes stay in the checkout:

- `dashboard/src/pageStoryReviewOpening.tsx`
- `dashboard/src/DashboardActions.tsx`
- `dashboard/src/dashboard-actions.css`
- `dashboard/frontend-tests/review/review-changes-current-scope.spec.ts`
- `.planning/slice-plans/899-review-the-current-scope-from-the-toolbar/PLAN.md` (coordinator Execution section only)

Slice clock at the stop: paused, elapsed 17.2 active minutes, overrun true, storyOverruns 1.

## Failure signature

`with nothing selected Review changes keeps the Project Intent file and view` times out clicking `Repository files` `/^Expand /` before the file button `dashboard/tests/kept.spec.ts` exists. The failure screenshot lists `a-first.spec.ts` and `z-later.spec.ts` under `dashboard/tests`. The toolbar action is never pressed.

Reproduction so far: 1 of 1 post-change full-file runs (`focused-spec.log`, exit 1, 3 passed, this case failed, 18.67 s). The earlier fail-first full-file run (`fail-first-project-intent.log`) reached the missing toolbar button for this case, and that run never opened Intent from the Taken case because the action was absent.

Conditions: macOS, Node 24.21.0, Vitest browser Chromium, one worker via `npm run test:dashboard:frontend`, load near 5. This story's uncommitted spec and opening code are in the tree. No CI run.

## Hypothesis for the next run

`boardWork` publishes every case at revision `"a".repeat(40)` for source `open-dough`. `memoizedAnswer` / `keptAnswer` in `dashboard/src/answerMemo.ts` keeps Intent locations for one browser session under `source` + `revision`. The Taken case opens Intent and reads locations for `a-first.spec.ts` and `z-later.spec.ts`. The Project Intent case then shows that kept answer instead of its own `kept.spec.ts` fixture.

Stopping count: 1 reproduction of this case alone. Do not rerun the full file in this round.

- If that case passes alone, the shared memo is confirmed and the full-file failure stays the failing reproduction.
- If it fails with the same missing `kept.spec.ts` tree, the case's own fixture is at fault and the shared-memo hypothesis is refuted.

## Round 1

Load at the first launch: 6.08 / 7.11 / 5.92. Cumulative active minutes about 0.5. The `test.skip` instrument was reverted after the run.

The runner rejected `-t` (`The test:dashboard:frontend command does not support: -t.`). Record: `diagnosis-project-intent-isolated.log`, exit 1. That launch is not a reproduction.

The one reproduction used `test.skip` on the other three cases, then the same file command. Record: `diagnosis-project-intent-alone.log`, exit 0. The Project Intent case passed in 1533 ms (`Tests 1 passed | 3 skipped`). It found `kept.spec.ts`, pressed Review changes, and kept the file and Proof view.

## Result

Hypothesis confirmed. The case's own fixture works. The full-file failure in `focused-spec.log` is the failing reproduction: the Taken case opens Intent first and `keptAnswer` keeps those locations for source `open-dough` at revision `"a".repeat(40)`. `intentReadsPublishing` ignores the requested revision, so the first read wins for that key.

Leading fix, in the parked spec only: give the Project Intent `boardWork` a different `revision` so its locations key is not the Taken case's. Then rerun the whole file. That reproduction is the fix's proof. Product opening code stays. Typecheck and the consumer trace are still owed by the slice.

No unrelated defects. Environments ruled out: the case alone, on this host, one run.
