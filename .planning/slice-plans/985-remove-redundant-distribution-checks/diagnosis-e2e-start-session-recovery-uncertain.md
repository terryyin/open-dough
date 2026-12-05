# Diagnosis: e2e-start-session-recovery-uncertain

## Failure signature

- CI run 47531182246 attempt 1, job "e2e / shard 1/6" (145708502499), SHA
  9c63ebd48. `e2e/launches/agent-launch-start-session-recovery.spec.ts:57`:
  poll at line 139 expected attempt outcome `launched`, received `uncertain`;
  "Test timeout of 30000ms exceeded" (whole-test budget, not the poll's).
- Artifacts: e2e-failure-output-1 trace.zip and error-context.md (downloaded to
  the repair job tmp, untrusted).
- Attribution: this story changed only Distribution tests; it touches none of
  the failing spec's code paths. Repair still owed.

## Evidence from the CI trace

- Timeline (test-relative): first Continue click 5.98 s (refused, still
  running, as intended); `hold.release()`; poll on the kept start's `session`
  passed at 6.27 s; second Continue click 6.27 s; POST /continue ~0.3 s after
  the first one; outcome stayed `uncertain` until the test budget ended at
  29.5 s.
- Final page snapshot: the recovery card still shows "This session's earlier
  start is still running on this machine, so it was not continued." — the
  second Continue was answered the same way.

## Hypothesis H1 (leading)

`scriptSession` (dashboard/server/unattachedStartScript.ts) writes the
established session (`keepEstablishedSession`) and only afterwards drops the
attempt from `running` in its `finally`. `replaceMachineJson` makes the file
visible at `rename`, then still awaits `rm(temporary)` before resolving. The
spec treats "session visible in session-starts.json" as "start ended" and
clicks Continue at once; under load the click lands in that window and
`preContinuationAnswer` answers `startStillRunning`, so the attempt stays
uncertain and nothing launches.

### Experiment 1 (forced reproduction)

Temporary diagnostic edit: a 1 s delay in `scriptSession`'s `finally` before
`running.delete`. Run the spec once. Stopping count: 1 run; H1 holds if it
fails with the same signature (line 139, `uncertain`), refuted if it passes.

Result: reproduced the exact signature in 1/1 run (line 139, `uncertain`,
test timeout), record `$E/ci1-forced-repro.log.run.json`, load 3.62. H1
holds. Diagnostic delay reverted.

## Repair

The start ends when its established session is written: `scriptSession`
drops the attempt from `running` in the store's `afterWrite` (still under the
lock, right after the rename) through `keepEstablishedSession(..., ended)` and
`changeKept(..., changed)`; `finally` still ends it on every other path.

### Experiment 2 (repair under the forced window)

Repair plus the same 1 s diagnostic delay in `finally`. Stopping count: 1
run; the repair holds if the spec passes. Then remove the delay and run the
spec `--repeat-each=10`; stopping count 10, any failure refutes.

Result: with the repair and the 1 s delay still in `finally`, the spec
passed 1/1 (`$E/ci1-repair-forced.log.run.json`, load 4.53). Delay removed.
Acceptance (`$E/ci1-repair-proof2.log.run.json`, load 4.15 to 5.41, exit 0):
`lint --authored` clean; 7 backend launch specs that read or write kept
session starts, 19 tests passed; 6 e2e consumers of the kept session start
(start-session-failed, unconfirmed-input, codex-creation, cursor recovery and
stops, recently-done reopen) 14 passed; the failing spec `--repeat-each=10`
10/10 passed. (A first attempt, `$E/ci1-repair-proof.log`, stopped at lint:
`require-await` in keptStarts.ts, fixed.)

## Status

Round 1, cumulative about 6 active minutes. Cause confirmed (forced
reproduction) and repaired; no natural local reproduction was attempted.
Temporary diagnostic edits: none remain. No unrelated defects found. DD-296
(closed fixture port restart) is a different signature and was not touched.
