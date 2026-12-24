# Diagnosis: dashboard-frontend

Identity: SEED-360#view-cursor-task-token-usage
Failed SHA: `1fba0b22c4d0dec6b80a28397a6afea6a3f6dab0`
Current HEAD: `641116e53336d51e85d002fc425cd0d0836921c5`
Run: 51631567925 attempt 1
URL: https://github.com/terryyin/open-dough/actions/runs/51631567925
Failed job: `dashboard-frontend` jobId 159591897518
Failed step: 11 `Run the group's browser tests` (`npm run test:dashboard:frontend`)
Job URL: https://github.com/terryyin/open-dough/actions/runs/51631567925/job/159591897518

## Evidence

- Diagnostic inventory incomplete. Gap: job 159591897518 `log-unavailable`.
- `logUnavailable`: GitHub request `repos/terryyin/open-dough/actions/jobs/159591897518/logs` failed: `gh failed`.
- One retry of `ci-github-diagnostic.mjs failure` returned the same gap.
- Missing logs are unknown evidence, not a pass.
- Copied diagnostics: `seed-360-ci-51631567925-diagnostic.json` and `seed-360-ci-51631567925-diagnostic-retry.json` under the worktree evidence directory.
- Workflow `keep-dashboard-reports` retained `dashboard-frontend-times`, CI proof fragments, and `dashboard-frontend-failure-output`. Those artifacts were later downloaded without `gh` into `slice8-ci-artifacts-51631567925/`.
- Local `dashboard/frontend-tests/test-results/` was empty at repair start.
- Slice 8 published `1fba0b22` (`Price this machine's GraphBuild history.`). That commit changed `dashboard/server/usageGit.ts` and added `dashboard/backend-tests/usage-history/usage-git-timeout.spec.ts`. It did not edit frontend sources. Execution-complete commit `641116e5` changed only PLAN.md.
- Earlier slices did edit frontend Usage files, including GraphBuild frontend specs and page objects.
- Checkout at repair start: HEAD `641116e5` on `cursor/view-token-usage-for-dashboard-launched-cursor-t`. Unowned untracked diagnosis record only.

## Round 1

Cause unknown. Round 1, remainingMinutes at start of experiments: see clock.

### Focused Usage frontend recovery

Hypothesis: the CI `dashboard-frontend` failure is a GraphBuild Usage frontend regression from earlier slices, visible in `system-settings-usage` specs, even though slice 8 did not edit frontend sources. Stopping count: 1 focused run of `system-settings-usage` on this Mac at HEAD `641116e5`, AC power.

Result: `slice8-ci-dashboard-frontend-usage-recover.log.run.json`, exit 0, HEAD `641116e5`, uncommitted diagnosis only. Authored lint passed. 13 files, 41 tests passed in 11.36s. GraphBuild choose journey, empty Tools prompt, Codex and Claude Usage answers, and coverage wording in that filter stayed green. This refutes a current local Usage-filter failure. The CI failing spec is still unknown.

### Full-suite recovery

Hypothesis: the CI failure is a dashboard-frontend assertion, timeout, or suite deadline in the whole frontend group, not only Usage. Stopping count: 1 local full `test:dashboard:frontend` on this Mac at HEAD `641116e5`, AC power, installed dashboard left on 4173, CI observer left running. Then one focused reproduction of the named failing tests before any product or test edit.

Expensive-proof decision retained: host this Mac, AC power confirmed, competing work is the installed dashboard on 4173 and this coordinator's CI observer. Additional observed load: lizard worktree benchmarks and Playwright MCP processes. Local frontend workers default to 2.

Result: `slice8-ci-dashboard-frontend-full-recover.log.run.json`, exit 0, HEAD `641116e5`. 413 files, 1361 tests passed in 261.19s. Local 2-worker suite did not reproduce the CI failure. `backlog-resolve-published.spec.ts:111` passed in 61ms.

### CI artifact recovery

Unauthenticated GitHub job metadata: only `dashboard-frontend` failed. Browser step ran 17:10:16Z–17:13:02Z (~166s), so the 450s deadline is ruled out. Job logs stayed unavailable. Workflow artifacts existed. Downloaded with the stored GitHub token, without `gh`:
- `slice8-ci-artifacts-51631567925/frontend-proof/frontend-test-proof.md`: 1360 passed, 1 failed
- `slice8-ci-artifacts-51631567925/failure-output/vitest-2026-12-24T17-10-16.731Z-2332/vitest.json`

Failure signature:
`dashboard/frontend-tests/navigation/backlog-resolve-published.spec.ts`
`a repeat of a task the page had not read asks for the newest Backlog`
`AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times`

The assertion is `expect(readAfresh).toHaveBeenCalledTimes(1)` after `await editEnded()`. The sibling case `the published task asks once for the newest Backlog, before the session has started` polls `readAfresh`. Production `usePublishedConflictRead` calls `readAfresh` from a `useEffect`. Slice 8 did not edit this spec or `publishedConflictRead.ts`. Frontend tests mount components and do not start `dashboardServer`, so the slice 8 `usageGit` timeout is not on this path.

### Focused pre-fix reproduction

Hypothesis: the CI signature is a race: the edit ends before `usePublishedConflictRead`'s effect calls `readAfresh`, and the test asserts immediately. Stopping count: 1 focused run of `backlog-resolve-published` at HEAD `641116e5`. If that passes, 1 `CI=true --workers=4` run of the same spec as a closer CI match.

Result: `slice8-ci-dashboard-frontend-focused-before.log.run.json`, exit 0. 12 tests passed. The named case passed in 91ms. Signature not reproduced.

`BacklogEditor` clears the draft during render when `handOver === "taken"` (`keep(undefined)`). `usePublishedConflictRead` asks from `useEffect`. The failing assertion does not poll.

### CI-mode focused reproduction

Hypothesis: the same race appears under `CI=true` with 4 workers, matching a GitHub Ubuntu runner more closely than local 2-worker defaults. Stopping count: 1.

Result: `slice8-ci-dashboard-frontend-focused-ci-workers4.log.run.json`, exit 0. 12 tests passed. Named case passed in 81ms. Signature not reproduced.

CI failing case duration was 488.7ms, including failure screenshot capture. work.revision is `a`.repeat(40); the published task revision is `e`.repeat(40), so `shows()` is false unless the task is listed.

### Instrumentation

Local focused and CI-mode focused runs did not reproduce. Next experiment is a different kind: temporary diagnostic in the failing case records `readAfresh` call count immediately after `editEnded`, then after a poll. Stopping count: 1. Revert the diagnostic edit afterwards. If the call is still missing after the poll, production did not ask. If it is missing immediately and present after the poll, the race is observed.

Result: `slice8-ci-dashboard-frontend-diag-readafresh.log.run.json`, exit 0. `DIAG readAfresh immediate=1 afterPoll=1`. Locally the effect had already asked by the time `editEnded` returned. Diagnostic edit reverted.

### Forced delay injection

Hypothesis: the failing assertion does not wait for `usePublishedConflictRead`'s effect. A 20ms delay before `readAfresh` makes the current assertion fail with 0 calls, matching the CI signature. Stopping count: 1. Revert the delay after the observation. This is a forced reproduction, not yet the natural CI timing.

Result: `slice8-ci-dashboard-frontend-forced-delay-before.log.run.json`, exit 1. Same signature as CI: `a repeat of a task the page had not read asks for the newest Backlog`, `expected "vi.fn()" to be called 1 times, but got 0 times` at the immediate assertion after `editEnded`. The sibling poll case stayed green. Cause confirmed: the test does not wait for the effect that asks for the newest Backlog. Temporary delay still in `publishedConflictRead.ts` until the poll fix is proved against this reproduction.

`backlog-resolve-no-task.spec.ts` also asserts `readAfresh` immediately after `editEnded`. Next: one delayed run of that spec to see whether the same race reaches it. Stopping count: 1.

Result: `slice8-ci-dashboard-frontend-forced-delay-no-task.log.run.json`, exit 1. Two cases failed with the same 0-call signature: `a lost answer's attempt in claude is followed until its task is published` and the Codex twin.

### Repair

Poll `readAfresh` after `editEnded` in both specs, matching the existing poll in `the published task asks once for the newest Backlog`. Keep the 20ms delay for the reproduction proof, then revert `publishedConflictRead.ts`.

Forced-delay proof after the poll: `slice8-ci-dashboard-frontend-forced-delay-after.log.run.json`, exit 0, 2 files, 29 tests. Delay reverted; `publishedConflictRead.ts` matches HEAD.

Focused proof after revert: `slice8-ci-dashboard-frontend-focused-after.log.run.json`, exit 0. Authored lint passed. 2 files, 29 tests. The CI-named case and the two no-task twins passed.

### Full-suite proof after the fix

Hypothesis: the only dashboard-frontend failure on this revision was the un-polled `readAfresh` assertion, so the full suite now passes. Stopping count: 1. AC power confirmed. Competing work remains the installed dashboard on 4173 and the CI observer.

Result: `slice8-ci-dashboard-frontend-full-after.log.run.json`, exit 0. 413 files, 1361 tests passed in 182.68s. The CI-named case passed. GraphBuild Usage frontend cases in the full suite stayed green.

## Round 1 complete

Cause confirmed and repaired. Temporary delay and diagnostic edits reverted. Uncommitted repair: poll `readAfresh` in the two backlog-resolve specs. Coordinator paused the round at cumulativeMinutes 7.1, remainingMinutes 7.9, overrun false.
