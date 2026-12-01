# Frontend session reconciliation retry

Round 1 began on slice 4's accepted revision `61872677c50448b85fb2e8503adb0b9c49f5f7a3`.
Slice 5 paused with 9.6 active minutes left. Its work is held at
`c9a945933becb1f9273a34875596d843ca71d0d6` in the managed repair stash.
No other active checkout had edits to the failing spec.

GitHub Actions run [46655005210, attempt 1](https://github.com/terryyin/open-dough/actions/runs/46655005210/attempts/1),
frontend job 142669158877, failed at
`dashboard/frontend-tests/sessions/machine-session-stream-fallback.spec.ts:107`.
The failed reconciliation case saw two mocked reads when its retry
assertion expected three. 1070 other frontend cases passed. The case and
its product code are unchanged from the passing earlier story revisions.
The run was still in progress at the first diagnosis. Its terminal inventory
identified this as the only failed or cancelled job. Slices 1 and 2 previously
passed full CI with the same case and product code.

The first experiment runs the focused spec once on the clean repair
checkout to distinguish a repeatable mounted-browser failure. The leading
hypothesis is that the test advances the fake clock before React has
committed the failed-read effect that schedules the retry. If the failure
does not recur directly, change the experiment to observing and controlling
that boundary, with one forced schedule to test the explanation.

The unmodified focused spec passed all 4 tests on macOS at two workers.
The terminal record is `ci-session-fallback-before.log.run.json`, with
strict status in `ci-session-fallback-before.json`. This single pass
does not rule out the CI ordering.

The next experiment runs the failing case once with a controlled failure
response. It holds the second read's answer until the existing clock advance
finishes, then releases an undefined answer and observes the request's
AbortSignal. If the clock outruns the failed read's cleanup and rearm, two
calls will remain after the existing advance and the existing three-call
assertion will fail. The signal will still be live during the advance and
abort after the failed read settles. The temporary diagnostic edit is
limited to the case in `machine-session-stream-fallback.spec.ts`.

The first launch stopped at authored lint because the project's TypeScript
library target does not type `Promise.withResolvers`. A typed deferred
replacement stopped at a TypeScript internal error from the ESLint rule
`no-floating-promises`. No test executed in either launch. The next
instrument advances the clock synchronously inside the second read mock,
before the mock returns the undefined answer. This orders the existing
advance ahead of the failed-read cleanup without a deferred response type.
Run one actual observation with this ordering and stop after that run.

The controlled run reproduced the exact CI matcher result once in one
observation. Both checks of the Working row passed. After the mock advanced
the fake clock and returned its failure, the failed request's signal aborted.
At the original `toHaveBeenCalledTimes(3)` assertion, only two reads had occurred.
The filtered Chromium test exited 1 with no other test selected. The
terminal artifacts are `ci-session-fallback-forced-clock-before.log.run.json`,
`ci-session-fallback-forced-clock-before.log`, and
`ci-session-fallback-forced-clock-before.json` in the checkout's Git evidence
directory. The temporary diagnostic spec is preserved there and removed
from the worktree. No product file was edited.

In `useMachineOverview`, the failed response increments `readsSettled`.
The replaced effect aborts its request while cleaning up. The new effect
sets its fallback deadline from the clock at that time. On the forced
schedule the old test spent its interval before that deadline existed.
The repair should observe the failed request retire before advancing the
retry interval and preserve the held revision and still-open stream
assertions. A proof run can replay the same forced early advance and then
observe the originally intended retry interval after the request retires.

Round 1 ended after 4.2 active minutes. The confirmed cause is in the
existing frontend spec. It is outside the parked slice 5 changes.

The first repair experiment replayed the controlled early advance and
observed the failed request retire. It reached the third read before the
temporary assertion one millisecond before the interval. The maintained
case does not assert that millisecond boundary. The result is in
`ci-session-fallback-forced-clock-after.log.run.json`. One further
diagnostic run checks that no read occurred by the midpoint, then checks
the maintained result at the full interval. The third read must use the
held revision without closing the live stream and the row must disappear
on its answer. If this passes, remove the clock perturbation and run the
complete existing spec once.

The midpoint diagnostic passed its only selected test. It observed two
reads at the midpoint, the third asking for the held revision by the full
interval, the live stream left open, and the row removed after the answer.
The forced repair proof is `ci-session-fallback-forced-midpoint-after.json`
and its matching log and run record. Both forced cases had the same early
clock move inside the failed read mock.

The maintained case now waits for the failed read's AbortSignal to abort
before asserting the retained row and advancing the retry clock. The
diagnostic perturbations are outside the working diff. The full
`machine-session-stream-fallback.spec.ts` passed all four tests in mounted
Chromium with strict status, using two workers on the same awake Mac on AC.
The terminal record is `ci-session-fallback-after.log.run.json`. The local
result validates the repair candidate. Story branch CI remains pending
delivery.

One managed repair publication will trigger a branch workflow. The expected
result is that the frontend case observes the third read even when React
commits the effect late. If the same failure recurs in that covered history,
pause and reassess from the new attempt's evidence.

[Shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
