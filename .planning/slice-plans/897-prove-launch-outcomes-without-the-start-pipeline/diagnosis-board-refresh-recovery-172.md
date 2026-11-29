# Diagnosis: board-refresh-recovery-172

Identity: SEED-413#start-launch-specs-without-the-start-pipeline
Scratch worktree: /Users/terryyin/.claude/jobs/a85183ed/tmp/repair-wt (detached at
6129e4d3b4160e03440e6dbb9a794fde75c44c89)

## Failure signature

GitHub Actions run 46213564985 attempt 1, job "e2e / shard 4/6" (141192436754).
`e2e/observation/board-refresh-recovery.spec.ts:128` "an automatic check that
named B before Refresh published C cannot replace C or the Refresh's time",
line 172 `expect(await boardConfirmedAt(page)).toBe(refreshedAt)`:
expected `2026-11-29T01:59:06.093Z`, received `2026-11-29T01:59:06.856Z`.

Artifact: `e2e-failure-output-4` (downloaded to
/Users/terryyin/.claude/jobs/a85183ed/tmp/ci-artifacts/run46213564985/e2e4, trace
extracted to .../trace4).

## Attribution

Slice 1 of this execution touched only dashboard/server start modules; the
spec, the schedule (`dashboard/src/revisionCheckSchedule.ts`) and the
confirmation path (`dashboard/src/snapshotRetrieval.ts` `confirm`) are not in
this story's diff. Pre-existing on trunk since e5fcbb39b; still owed.

## Hypotheses

- H1 (test race): the final step's `passTimeUntilAsked` returns once a fresh
  automatic check of C is asked, not answered. Product rule
  (`snapshotRetrieval.ts` `confirm`): an unchanged check of the shown revision
  with a later `confirmedAt` replaces the shown time. When that answer lands
  before `boardConfirmedAt` reads, the time is the fresh check's.
- H2 (product bug): the held check that named B writes its time once released.

## Round 1 evidence (CI trace)

Trace network (page context) of the failing run:

- 05.771 `since=61a5…` (A; the held check naming B): status -1, aborted by
  the page when Refresh was pressed (~05.945).
- 05.945 `fresh=1` Refresh read: revision db343… (C), `confirmedAt`
  `01:59:06.093Z` (= expected value).
- 06.808 `since=db343…` (C), 54 ms, answer
  `{"revision":"db343…","changed":false,"confirmedAt":"2026-11-29T01:59:06.856Z","askedAt":"2026-11-29T01:59:06.822Z"}`
  (= received value).

The received time is exactly the fresh unchanged check of C's confirmation,
not the B check's (that request was aborted, its answer never reached the
page). Supports H1; refutes H2 for this failure.

## Forced reproduction (before fix)

Hypothesis H1; stopping count: 3 repeats of the case. Diagnostic edit: one
`await untilPageRequestsAnswered(page)` after the final `passTimeUntilAsked`,
so the fresh check of C is answered before `boardConfirmedAt` reads. Expect
the same signature (received = the fresh check's later time) every repeat.

Result: 3/3 failed with the signature (received = later time), e.g. expected
`02:10:07.679Z`, received `02:10:07.940Z`, at the added line's following
assertion. Load ~5-23 (1-min/5-min), 1 worker, macOS. H1 confirmed.
Log: `$EV/forced-before.log` (EV = repair-wt `git rev-parse --git-path open-dough/evidence`).
Diagnostic edit reverted.

## Discrimination baseline: guards removed, original case

Experiment: remove both `if (checking.signal.aborted) return;` guards from
`dashboard/src/revisionCheckSchedule.ts` (temporary), run the unfixed case
once, to learn which step the guards protect. Stopping count: 1.

Result of the single run: passed (the strict reporter prints nothing on a
pass; a `--reporter=line` sanity run, not proof, showed "1 passed (5.6s)").
Reading: `dashboard/src/authenticatedGet.ts` passes the schedule's signal to
`fetch`; pressing Refresh starts a read, the schedule's effect cleanup aborts
the held check, and the page's fetch rejects at once (CI trace: status -1 at
Refresh). The route's later `fulfill` never reaches page code, so the B
answer cannot resolve `checkRevision` after the abort; with guards removed,
the rejection reaches `onFailed` as an AbortError, which shows nothing.

Next: confirm with 3 repeats (hypothesis: the unfixed case passes with guards
removed, i.e. it no longer discriminates the guards at this revision;
stopping count 3).

Result: 3/3 passed with guards removed (unfixed case). The case does not
discriminate the schedule's guards at this revision: since 39fbba2cd moved
the hold from origin to `page.route`, the page's own fetch abort already
drops the B answer.

## Fix

`e2e/observation/board-refresh-recovery.spec.ts`: the final step asserts C and
the Refresh's time after the released check's requests are answered, with
page time standing still, and no longer passes page time until a further
check is asked (that check legitimately confirms C anew at a later time).

## Discrimination experiments (fixed case)

D1: guards removed AND the check's fetch given a never-aborted signal
(temporary `dashboard/src/revisionCheckRead.ts` diagnostic), so the held B
answer reaches the schedule after Refresh. Hypothesis: fixed case fails.
Stopping count 2.
D2: guards restored, the check's signal still ignored. Hypothesis: passes.
Stopping count 2.

D1 result: 2/2 failed in the Then step at the fixed spec's line 172,
`expectPublishedRevision(page, C)` (received no revision: the late B answer
started a read). The fixed case catches a late answer reaching the schedule
without guards.

D2 result: 2/2 passed. The guards alone keep C and the Refresh's time when a
late answer reaches the schedule. Together with the guards-removed runs
(3/3 passed, fetch abort intact), the case discriminates only the removal of
both protections; neither alone at this revision. Diagnostic edits reverted.

## After-fix proof

Hypothesis: the fixed spec (both cases) passes every repeat. Stopping count:
`--repeat-each 10` on the whole spec file (20 executions).

Result: exit 0, 20/20 executions passed (54.9 s), load 15-17 (1/5-min),
macOS, default workers. Lint and Prettier check clean. Log
`$EV/after-fix-x10.log`.

## Unrelated defects / finding for the human

The case's commit message (e5fcbb39b) and plan 853 slice 6 say it fails with
`revisionCheckSchedule.ts`'s aborted-check guards removed. At 6129e4d3b that
is no longer true (3/3 passed without guards, fixed or not): the page's fetch
abort drops the held answer first. Plan 853 slice 6's own rule was "if no
path can reach it, record that with the evidence instead of a vacuous case".
Recommendation: keep the case as it is (it proves the cancelled check leaves
C and the Refresh's time, and fails when both the fetch abort and the guards
are gone) and record that the guards are a second line behind the fetch
abort; retargeting it needs product judgment.

## Status

Leading hypothesis: H1, confirmed (forced reproduction 3/3 before fix). H2
refuted by the CI trace: the B check was aborted and the shown time is the
fresh check of C's `confirmedAt`.
Temporary diagnostic edits: all reverted. Parked changes: none (scratch
worktree carries only the fix).
Round count 1; cumulative active minutes 6.8 (clock paused).
