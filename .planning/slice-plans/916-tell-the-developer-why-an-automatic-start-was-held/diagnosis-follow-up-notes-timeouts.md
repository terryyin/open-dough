# Diagnosis: follow-up-notes-timeouts

## Signature

`npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- 'backend-tests/(launches|sessions)/'`:
the same 11 tests fail — agent-launch-follow-up-notes-delivery.spec.ts
(:105, :163, :194) and agent-launch-follow-up-notes.spec.ts (:10) time out at
5 s, their onTestFinished cleanup at 10 s; then agent-launch-follow-up-notes.spec.ts:31
"The dashboard project configuration is already mounted"; and
agent-launch-follow-up-story-input.spec.ts:229 finds the leftover
`story-notes-delivery` attempt.

## Rate and conditions (before round 1)

- launches+sessions: 3 of 4 failed (evidence r6-launches-backend{,2,4}.log;
  passed r6-launches-backend3.log). Failed runs took 153-166 s vs 113 s.
- sessions/ + the three files: 1 of 2 failed (r6-narrow1 84 s failed, r6-narrow2 40 s passed).
- The three files alone 14/14; launches/ alone passes.
- Slice 6 without refactor: 2/2 passed (small sample).

## Tested tree (parked changes)

Uncommitted slice 6 + refactor: dashboard/server/{automaticStartInbox,launchBoundary,sessionAlerts,terminalNotifier}.ts,
dashboard/src/dashboardDestination.ts, dashboard/test-support/{dashboardPage,messagesPage}.ts,
dashboard/test-support/support/automaticStartReport.ts,
dashboard/backend-tests/launches/automatic-start-notification.spec.ts,
e2e/launches/automatic-start{,-messages}.spec.ts.

## Round 1

Reading: every backend vitest worker shares one disposable HOME, so the machine
attempt/record stores and their directory locks (`machineJsonLock.ts`, 10 s
bounded wait) are shared across worker processes. A 5 s test timeout plus a
10 s hook timeout matches a stuck in-process write chain or a lock held by a
live process. The real notifier sender resolves to
`$HOME/.open-dough/.../notifier/Open Dough.app` under the disposable HOME, so a
real send is ENOENT (no real notification).

Hypothesis H1: some live worker holds a machine store lock (or the in-process
attempt write chain is stuck) for >15 s while the failing files run.
Experiment: temporary instrument in `machineJsonLock.ts` — on acquisition write
the acquiring stack beside the owner pid; a waiter past 3 s appends lock path,
owner pid and owner stack to a diag file in the evidence dir. Run
sessions/ + the three files up to 3 times, stopping at the first failure.

### Result (instrumented runs, evidence `d1-narrow{1..4}.log`, `d1-lockdiag-run1.txt`, `d1-lockdiag.txt`, instrument `d1-lock-instrument.diff`, load `d1-load.txt` 1.7-13)

- Command: `npm run --silent test:dashboard:backend -- 'backend-tests/(sessions/|launches/agent-launch-follow-up-(notes|notes-delivery|story-input)\.spec)'`.
- Runs: 1 failed (matched signature), 2 and 3 passed, 4 failed (matched).
- Both failures: the shared test HOME's `agent-launches.json.lock` (records
  lock) was held by a **dead** process and had **no owner record**
  (run 4: `entries=stack holderAlive=false`). The lock's acquiring stack was
  `updateRecord ← launchRecording.session ← hosts/codex/conversation.ts:34`
  from a sessions-spec worker (a native connection ending at worker teardown).
  `machineJsonLock.ts` never reclaims an ownerless lock, so each later
  records write waits its 10 s and fails: the follow-up-notes tests take the
  records lock (5 s test + 10 s hook timeouts), their cleanup fails, and the
  next files see leftovers ("already mounted", leftover attempt).
- The owner record was unlinked but the `stack` file and directory remained:
  the remover was ended partway through its synchronous recursive `rmSync` of
  the lock (Vitest SIGTERMs fork workers after `stop`, which is when the
  leaked native connection's ending write runs). Without the instrument the
  same interruption leaves an empty directory — the same permanent lock.
- H1 confirmed. Attribution: not this story — no slice-6 or inbox code is on
  the holder stack; the defect is in committed `machineJsonLock.ts`
  (removal not atomic). Not separately reproduced at HEAD (rate ~50% needs
  many runs); the forced reproduction below fails on the committed lock code.
- Inbox/notifier hypothesis refuted for this signature: the notifier
  resolves under the disposable HOME (ENOENT, no real notification) and the
  stuck lock is the records lock, which the inbox never takes.

### Fix

`dashboard/server/machineJsonLock.ts`: every removal (release, exit cleanup,
abandoned-lock reclaim) first renames the lock aside
(`<lock>.<uuid>.removed`) and only then deletes the copy, so an interrupted
removal leaves the whole lock or none of it at the lock path.

Forced reproduction (fails before the fix): new
`dashboard/backend-tests/launches/start-store-exit-lock.spec.ts` case "a
writer killed while removing its lock…" — a writer whose `rmSync` of the lock
unlinks `owner` then SIGTERMs itself. On the committed lock code it timed out
at 5 s (`d1-killed-before-fix.log`, exit 1); with the fix the lock specs pass
(`d1-lock-specs.log`, 235/235, with lint). The existing owned/abandoned
removal cases match the renamed-aside copy too (`isLock` now `includes`).
`serverFsHook.ts` `fsSyncHook` accepts `rmSync`.

Temporary instrument reverted (saved as `d1-lock-instrument.diff`).

### Proof batch (stopping count stated before running)

Hypothesis: with rename-first removal the signature no longer appears.
Stopping count: 4 consecutive passes of
`npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- 'backend-tests/(launches|sessions)/'`
(at the observed ~50-75% failure rate, 4 passes leaves <7% chance of a
surviving defect); stop at the first failure.

Proof batch result: runs 1-2 passed (773/773), run 3 failed with the same
11-test signature (`d1-proof{1,2,3}.log`, load 2.3-4.9). The rename-first
removal fixes a real interruption defect (forced reproduction) but **not the
whole cause**: another path still strands the records lock.

Next experiment (round 1, continued): instrument back on top of the fix
(also lists `.lock*` siblings to see leftover `.removed` copies). Run the
narrow command up to 4 times, stopping at the first failure.
Narrow runs 5-8 with fix + instrument: 4/4 passed (`d1-narrow{5..8}.log`).
Next: full launches+sessions scope with the instrument, up to 3 runs, stop at
the first failure (`d1-full{1..3}.log`).
Full runs with fix + instrument: 3/3 passed (`d1-full{1..3}.log`, load 3.5-5.9).
Instrumented total 7/7 passes vs uninstrumented fix 2/3: the instrument's
extra `stack` file inside the lock may change the race. Next: waiter-only
instrument (no file added to the lock; logs entries, owner, owner liveness,
`.lock*` siblings) on the full scope, up to 4 runs, stop at first failure
(`d1-wfull{1..4}.log`).
Waiter-only instrument, full scope: 4/4 passed (`d1-wfull{1..4}.log`, load
3.5-5.0). With the fix: 13 passes, 1 failure (proof run 3) across all
batches; before the fix 4 of 10 relevant runs failed. A rarer residual
mechanism remains uncaptured. Hypothesis H2 (unconfirmed): the
attempts→records lock order is inverted somewhere across processes (run-1
diag showed pid 71921 holding the attempts lock while waiting on records, and
pid 71605 waiting on attempts), which would also time out both waiters at
10 s. Next: waiter-only instrument, full scope, up to 4 more runs, stop at
first failure (`d1-wfull{5..8}.log`).
Waiter-only runs 5-8: 5 and 6 passed, **7 failed with the signature**
(`d1-wfull7.log`, `d1-lockdiag.txt`, load 5.5). Captured state: the shared
HOME's `agent-launches.json.lock` was an **empty directory** (no owner, so
never reclaimed), next to `agent-launches.json.lock.<uuid>.removed` (an
interrupted removal the fix contained). H2 (lock-order deadlock) refuted for
this failure: the stuck lock persisted for more than 45 s, longer than any
bounded wait.

## Leading hypothesis (round 1 end)

Same root as H1, second window: a test worker that Vitest SIGTERMs during
teardown, while a leaked native connection's ending write
(`hosts/codex/conversation.ts` → `updateRecord`) is taking the shared HOME
records lock, dies between `mkdirSync(lock)` and the synchronous owner
write. The empty lock then counts as "held by a human or test" and is never
reclaimed. The rename-first removal closes the removal window only.
Pre-existing (committed `machineJsonLock.ts` and committed sessions specs);
not caused by slice 6.

Fix totals: before the fix 4 of 10 relevant runs failed; with
rename-first removal, 2 of 19 failed.

## Design judgment needed (stop)

Closing the creation window needs one of these:
1. **Recommended:** make creation atomic with its owner. Create a staging
   directory with its `owner`, then rename it onto the lock path. Cost:
   POSIX rename replaces an *empty* existing directory, so an ownerless
   empty lock (today "held by a human/test", e.g. start-store.spec.ts:78,
   launch-attempts-across-processes.spec.ts:146) would be taken over. Those
   tests and the module contract must then use an owner-recorded (live pid)
   lock to mean "held".
2. A SIGTERM listener in the lock module (signals run between turns, so the
   synchronous lock steps finish; the listener then removes held locks and
   re-raises). This interacts with the server's own SIGTERM lifecycle
   (`boundaryServer.ts`, `incidentLifecycle.ts`).
3. Test hygiene only: find the sessions spec that leaves a native (Codex)
   connection whose ending write runs at worker teardown, and settle it
   before the file ends. This removes the trigger, not the stranding.

Next discriminating experiment once chosen: a forced reproduction (a writer
whose `mkdirSync` of the lock is followed by a self-SIGTERM before the owner
write) that fails on the current code, then the proof batch below.

## State left

- Kept (uncommitted, not instrumented): rename-first removal in
  `dashboard/server/machineJsonLock.ts`; the regression case and `isLock`
  widening in `dashboard/backend-tests/launches/start-store-exit-lock.spec.ts`;
  `rmSync` in `dashboard/test-support/support/serverFsHook.ts` `fsSyncHook`.
- Temporary instruments: reverted (saved: `d1-lock-instrument.diff`,
  `d1-lock-fix-plus-instrument.diff`).
- Parked slice-6 changes: untouched.
- Checks with the kept fix: `typecheck:dashboard` + lint + lock and
  automatic-start backend specs, 251/251 (`d1-final-checks.log`).
- Owed proof after the remaining fix: 4 consecutive passes of
  `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- 'backend-tests/(launches|sessions)/'`.
- Round 1 of 3; see the clock for cumulative minutes.

## Round 2 (coordinator decision: option 3; keep rename-first removal; lock contract unchanged)

Hypothesis H3: a sessions spec (or its shared support) leaves a native Codex
connection observed by `hosts/codex/conversation.ts` `observe` open past its
test, so its ending callback (`record.session` → `updateRecord`) writes the
shared-HOME records when the worker is torn down. Experiment: find which
spec's teardown ends the connection (instrument `observe`'s ending callback
to log the current test file/state), then add an observation that fails
when a connection is still observed after the spec's tests. Stopping count:
the leak observation fails before the fix and passes after; then 4
consecutive passes of the owed proof command, stopping at the first failure.

### Round 2 result

Instrument (temporary, removed): a log line in `hosts/codex/conversation.ts`'s
lost-connection callback with the Vitest worker's current file and test.
Before (`d2-sessions.log`, `d2-codex-lost-before.txt`): the losses whose
current task was the *file* (after the last case's teardown) came from
`admitted-session-shared-checkout-completion.spec.ts`,
`admitted-session-no-change-completion.spec.ts` and
`agent-launch-session-options.spec.ts`. Each teardown closes the fake Codex
(`native.close()` / `codex.close()`) while the dashboard's own Codex
connection is still observed, then `vi.unstubAllEnvs()` restores the shared
test HOME. The connection then notices the loss and its `record.session` →
`updateRecord` writes the shared-HOME records at worker teardown. H3
confirmed.

Fix: each of those teardowns first retires the dashboard's Codex connections
(`launchHost("codex")?.close?.()`, the host's own `closeCodexConnections`,
as `AgentLaunches.close` does), then closes the fake. After
(`d2-sessions-after.log`, `d2-codex-lost-after-sessions.txt`): no
file-level or teardown losses; only the deliberate in-case loss of
agent-launch-done-codex-intent remains. launches/ (`d2-launches.log`,
`d2-codex-lost.txt`): only deliberate in-case losses
(agent-launch-codex-lifetime). Lock contract unchanged. `.removed`
leftovers are not swept.

Proof batch: hypothesis — with the teardown leak settled and rename-first
removal, the signature no longer appears. Stopping count: 4 consecutive
passes of the owed command (`d2-proof{1..4}.log`), stop at first failure; then
typecheck.

Proof: `d2-proof1..4` all passed (773 passed, 1 skipped each; load 3.8-6.4),
`typecheck:dashboard` passed (`d2-typecheck.log`). Diagnosis closed in
round 2; clock paused at 10.2 cumulative minutes. No temporary diagnostic
edits remain.
