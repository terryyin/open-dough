# CI diagnosis for the Settings terminal attach

## Round 1

- Owned revision `44e861b6f2da29ca612cc50bd9ecf0d61ae045e1`, GitHub Actions [run 46207641126, attempt 1](https://github.com/terryyin/open-dough/actions/runs/46207641126/attempts/1), [E2E shard 1](https://github.com/terryyin/open-dough/actions/runs/46207641126/job/141173896107).
- Signature: `e2e/configuration/system-settings-running-session.spec.ts:44` saw empty xterm rows through the five-second expectation for `attached`, before opening Settings.
- The published increment changes backend fixtures and their in-process HTTP support. The failing test uses a production Preview server and the project-add fixture, which are outside that increment's diff. This is initial attribution, not a repair exemption. No other repair owner was identified.
- The first inventory had one failed job and three ongoing shards. The next had the same failure and one ongoing shard. Keep both diagnostics in Git's `open-dough/evidence` directory and settle the attempt inventory once terminal.
- Slice 2's 12 test and fixture edits are parked in `025dfd670233a4fafd49101b710a86c1a42a94ad`. They do not participate in diagnosis.
- The Linux shard failed once. Local reproduction is unmeasured. At setup the macOS host was on AC with 16 logical cores and load about 33. Use one worker for a focused reproduction and save its trace outside runner cleanup.
- First hypothesis: the browser's wait for a native terminal prompt races launch and attach in Preview. Inspect the CI trace's request and WebSocket sequence and process evidence before selecting a bounded local reproduction or controlled event injection. A test that passes alone does not resolve the CI failure.
- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

### Trace and controlled check

The terminal job inventory is complete and names only this failure. The first
prompt appears in the original CI trace at t=60,893 ms, just after the
`attached` assertion's five seconds from t=55,859 ms. The browser poll at
t=56,961 ms took 2,584 ms, then the terminal upgrade completed at about
t=60,538 ms. Connection refusals first occur during fixture teardown. The test
starts its terminal rendering expectation while startup is still running.

Run one focused attempt with the existing fake Claude launch held. Wait for
the actual native launch call, check the panel remains unavailable for the
old assertion's window, then let the native launch proceed. Expect the old
test to fail at the same assertion even though the launch is healthy after
release. Remove this diagnostic instrumentation before delivery. Keep the
original prompt expectation and the one-attach, PID and input-echo checks
when testing the fix.

The macOS reproduction used one Playwright worker under `caffeinate -s -i`
at `44e861b6f` and failed once in one attempt. It ended at the same original
`attached` expectation and the same 5 s bound. The held native call kept the
terminal absent rather than mounted with empty rows as in CI. That difference
narrows the case to asserting screen text before its startup prerequisite,
which the CI browser trace independently establishes. The force-before log,
trace, patch and strict test result are under Git's `open-dough/evidence`.

### Repair check

Round 1 confirmed the cause in 3.5 active minutes. Use the existing
`startedSessionTerminal` page helper to wait for the start to settle and
reach its terminal. Pass the Taken entry as a locator so either the panel
or the entry can establish readiness. Waiting for the entry first would
miss the Board when the panel covers it, as documented in
[ODF-497](../../../docs/maintainer/findings/ODF-497.md). The first repair
passed with the native hold and without it. Rerun once each after adopting
the helper's panel-or-entry wait. Both must observe the original attach
surviving Settings and the same terminal accepting input before and after.

The final focused candidate passed once with the same forced hold and once
with normal startup on macOS, each with one test, one worker, and zero
retries. The scenario observes the native prompt, the first echo, a hidden
panel with the original attach still running while Settings is open, then
the prior transcript, input echo, and the same sole attach after Back.
Both terminal text waits and the runner use their existing defaults. The
forced hold was removed, and its exact patch remains with the proof. No
production code or shared helper definition changed. Worktree evidence:
`ci-repair-settings-forced-settled.json`, `ci-repair-settings-settled.json`
and `ci-repair-settings-return.md` in Git's `open-dough/evidence`.
