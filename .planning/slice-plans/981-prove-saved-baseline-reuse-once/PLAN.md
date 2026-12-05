# Verify saved baseline reuse with one real candidate launch

**Identity:** SEED-464#prove-saved-baseline-reuse-once

**Source:** [Verify saved baseline reuse with one real candidate launch](../../seeds/SEED-464-optimize-distribution-test-feedback.md#prove-saved-baseline-reuse-once)

## Goal and scope

Give maintainers fast feedback on baseline acquisition and one public-command
test that catches launching the wrong arms or judging a reused baseline
incorrectly. Replace the ten sessions in `native-comparison-baseline-reuse.sh`
with small, checked production calls and one E2E. Count the genuine capture
as setup and the subsequent candidate as the comparison's one new session.
Other archive, recovery, publication, installation and CI scheduling work
stays with its existing owners.

## Current decisions

- Keep the public shell command and its options. The acquisition adapter calls
  the checked production operation. The pair runner consumes its arm selection
  and retains responsibility for launch order, concurrency and waiting. Its
  observer and judge already own outcome and effort. Preserve the pair's
  input manifest when moving production code so it still identifies what ran.
- Reuse `baselineApplicability`, `assessBaseline`, `projectBaseline`, the
  acquisition finish logic and the shell judge. Use `makeMe.aNativeComparisonBaseline`
  for small archives and the existing committed pair fixture for the public
  command. The launch-command evaluation E2E owns a different historical case.
- [North Star, “Make production code directly testable instead of growing test support”](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  places the arm decision in production. [“Plain Vitest for unit tests; Playwright only for E2E”](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  places the scripted public journey under `e2e/distribution/`; Distribution
  unit cases use its existing Node runner.
- [ADR 0005, Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  gives the scripted host responsibility for repeatable harness evidence.
  [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  requires a comparable outcome before counting a saving. Keep the replacement
  when repeat measurements show a family saving including E2E cost, ordinary
  unit cases are below one second (aim for 100 ms), and the removed checks still have owners.

## Decisive premises

Observed in the preparation worktree at `e28bd25fa` on macOS, Node 24.21.0
and Homebrew Bash. Temporary specimens were removed.

| Premise | Consuming operation and result |
| --- | --- |
| The current matrix reaches both fresh and reused paths. | On AC, `caffeinate -s -i /usr/bin/time -p bash Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-reuse.sh` passed in 59.37 s. Its six comparisons counted launch deltas of 1, 1, 1, 1, 2 and 2 after two captures, including applied-settings mismatch, improved and regressed verdicts. Reference CI file time was 66.5 s in the [family baseline](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing). |
| A small real archive can reach projection, reporting and fallback. | Ran the current acquisition CLI's `prepare` and `finish` with a sealed one-turn builder archive, a matching basis and a private current assessor. Prepare wrote a reused decision and a separate assessment with matching source integrity. Finish read a candidate record with an unexpected applied model and changed the pair's settings condition. Adding required signal `turn-1-partial-work` to the assessor switched prepare to fresh with that exact missing input. The archive bytes stayed identical. `node --test --test-concurrency=1 Distribution/evaluation/tests/native-guidance-checks/native-comparison-baseline-applicability.test.mjs` passed 11 cases. |
| The checked boundary can reject errors in both directions. | With the locked compiler, `node_modules/.bin/tsc --noEmit --allowJs --strict --skipLibCheck --module nodenext --types node` on a scratch pair of `@ts-check` modules accepted the arm array and boolean caller. It rejected an invalid returned arm (TS2322) and a string caller argument (TS2345). Slice 1 repeats this on the actual production function and test caller. |
| A single E2E can distinguish a regressed candidate against a real saved baseline. | A scratch spec called the pair fixture's public capture (quiet) and sequential reuse (quiet → shortcut). `npm run --silent test:e2e -- --workers=1 --reporter=list distribution/saved-baseline-reuse.spec.ts` passed one case in 14.0 s (runner 16.0 s). The session-file count increased by one after capture. The record named the supplied archive, reused acquisition, regressed verdict and no effort gain. The [previous coverage finding](../../done/SEED-464_speed-up-git-heavy-distribution-checks.json) showed that a reuse-only false preserved verdict survives fresh-pair coverage; the restored assertion caught it at `1f15e26e6`. |

## Ordered slices

### 1. Know which sessions a saved observation requires

Type: Behavior
Status: done

Given a sufficient archive, prepare returns candidate only and projects the
historical arm. An explicit fresh request or an integrity-valid archive missing
a required assessor input returns baseline and candidate with its reason.
Expose this through the acquisition entry the shell actually uses, with checked
arguments and result. Keep the thin CLI usable as a script and make the
operation importable without reading process arguments on import.

Proof: call prepare with private files and the baseline builder. Check the
selected arms, fallback reason, unchanged archive, and the separate assessment’s
source integrity and changed assessor hash. Reuse the existing applicability cases for
revision, host, material input and usage decisions. Preserve the genuine fresh
launch and separate fresh export in the existing baseline-misses journey. Run a scoped
no-emit check in the normal verification path over production and the test
caller. Temporarily pass the wrong argument type and return an invalid arm;
observe both diagnostics, restore, and rerun.

### 2. Judge a saved observation against the candidate that actually ran

Type: Behavior
Status: done

Given an acquired baseline and a private retained candidate record, finish the
comparison through the production report path. A complete failed baseline and
passing candidate yields improved. Two matching passes yield preserved. If the
candidate applied a different model after a pre-launch match, the result is
not-comparable and the effort difference is not computed.

Proof: exercise finish on small real files and feed its observations to the
existing judge and effort reporter. Check that source path, observed time,
conditions, original assessment, historical measurement limit and baseline
effort come from the capture. Reuse slice 1’s archive integrity and
reassessment checks. Change the candidate's
applied setting while leaving its request unchanged to distinguish a reporter
that reads only requested settings. Avoid re-running the launcher for each
verdict.

### 3. Catch a reuse-only regression with one public comparison

Type: Behavior
Status: done

Capture the quiet payload through the public command in the existing Git fixture.
Snapshot the scripted host's session files, then compare the saved baseline to
the shortcut candidate through `--reuse-baseline`. Observe one additional
candidate session, the historical archive's identity, the failed candidate,
`verdict: regressed` and the effort standing that disallows a gain. Use the
single Distribution E2E exercised in preparation. Keep the actual capture
and count its time separately.

Proof: repeat the narrow fault from the linked coverage finding in the reused
pass/fail branch. Require this journey to fail on its verdict, then restore
and pass. Before deleting the matrix, account for its six scenarios: matched
reuse and improvement in slice 2, regression here, actual-settings mismatch in
slice 2, insufficient observation and explicit fresh in slice 1. Check the
fresh export, capture integrity and reassessment assertions under their owners.
Run both runner selectors after removal and verify each replacement is
scheduled. Retire the old file once its witnesses pass.

## Verification and measurement

Use the [shared timing criteria](../../seeds/SEED-464-optimize-distribution-test-feedback.md#family-timing).
Before changing the family, time the original matrix and applicability cases.
Repeat before/after on the same runner, worker count and comparable load.
Record Node case count, median, p95, maximum, count above 100 ms and outlier
causes. Include private setup and cleanup in cases. Separate file startup,
shared setup, full family elapsed and E2E seconds, counting the capture in
the total. Compare retained CI file timings with run 47464691067 attempt 1.
Report a missing hosted sample as pending. The 14 s observation establishes
feasibility. Execution measures the delivered suite.

Use Bash 5 on PATH. The [project gate](../../../AGENTS.md) requires a fully awake
Mac on AC power for long checks (verify with `pmset -g batt` and run under
`caffeinate -s -i`). Typical focused commands, from the project root:

```sh
checks=Distribution/evaluation/tests/native-guidance-checks
npm run --silent lint -- --authored && caffeinate -s -i bash scripts/test.sh "$checks"/native-comparison-baseline-{acquisition,applicability}.test.mjs "$checks/native-comparison-baseline-misses.sh"
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- --workers=1 distribution/saved-baseline-reuse.spec.ts
```

Include every actual test caller in the scoped typecheck and the focused
runner. Use Node's per-case report for timing. Check Distribution discovery
with `OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh` and E2E discovery with `npm run test:e2e --
--list --reporter=list distribution/saved-baseline-reuse.spec.ts`.
Apply post-change refactoring before commit, rerun affected proof, and follow
the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for local and hosted failures.

## Execution record

Story Branch Mode in `.worktrees/verify-saved-baseline-reuse-with-one-real-candid`
on `claude/verify-saved-baseline-reuse-with-one-real-candid`. The Take
`9c5e3b420` was accepted on `origin/main`. CI source: GitHub Actions `ci.yml`
(display name CI), observed on the execution branch by managed delivery.

Before-baseline at `9c5e3b420`, macOS on AC under `caffeinate -s -i`, load
average 5 to 6: `native-comparison-baseline-reuse.sh` ran 47.60 s and 43.00 s
alone. The 11 applicability cases took 78 ms and 109 ms per file run, each
case under 1 ms.

### Slice 1 learnings

- `prepareBaselineAcquisition` in `native-comparison-baseline-prepare.mjs`
  returns `{ arms, reason }`. The CLI's `prepare` prints the arms and the
  shell keeps them in `native_comparison_baseline_sessions`.
  `baseline-acquisition.json` stays the applicability decision that `finish`
  reads.
- The scoped check is `npm run typecheck:evaluation` over the `files` list in
  `Distribution/evaluation/tsconfig.json`. It extends
  `dashboard/tsconfig.base.json` because the test caller imports the checked
  `makeMe.mjs`, which reaches dashboard TypeScript. The bare flag form from
  preparation fails there with TS5097. The CI lint job and the pre-commit
  hook both run it (about 2.4 s).
- On the delivered code an invalid arm and a string `requireUsage` both report
  TS2322, since the operation takes one request object.
- Four acquisition cases take 2 to 13 ms each, 87 ms for the file.
  Discovery schedules the file through `scripts/test-jobs.sh`.

### Slice 2 learnings

- `native_comparison_pair_conclude` in `native-comparison-pair.sh` observes
  both arms, finishes the acquisition, judges and reports without launching.
  `native-comparison-baseline-judgement.test.mjs` calls it once per case on
  private files after the real prepare. `finishBaselineAcquisition` lives in
  `native-comparison-baseline-finish.mjs` behind the same CLI.
- Five judgement cases take 218 to 255 ms each, 1.26 s for the file. Each
  pays for one Bash process sourcing the pair runner, the observer, the
  finish CLI, the judge and the current assessor.
- For a reused baseline the pair observer already compares the projected
  settings with the candidate's applied settings, so reading only requested
  settings in finish keeps `not-comparable` and loses the reason. The
  `condition-settings` assertion is the one that fails on that fault.
- `capture.originalAssessment` is report-only. Applicability and projection
  decide from the current assessment.
- `baselineAcquisitionArguments` in the prepare module holds the CLI argument
  order; the shell's `native_comparison_baseline_acquire` is its other holder
  and stays covered by the launching journeys.

### Slice 3 learnings

- `e2e/distribution/saved-baseline-reuse.spec.ts` with its `.bash` companion
  captures the quiet payload and compares the shortcut candidate through
  `--reuse-baseline`. With the judge returning `preserved` for a reused
  passed/failed pair it fails at `verdict: regressed`, and passes restored.
  Reuse is now `native_comparison_baseline_sessions == candidate`; the fault
  in the linked finding keyed on the removed `native_comparison_baseline_reused`.
- The matrix was the only launched use of `--fresh-pair`.
  `native-comparison-baseline-misses.sh` now runs one explicit fresh pair over
  a matching capture and fails at its session count when the shell drops the
  flag. The matrix's harmless retention change is the applicability case
  "a changed retention script alone still matches".
- Scenario owners: matched reuse, improvement and applied-settings mismatch in
  the judgement test; regression in the E2E; insufficient observation and
  explicit fresh in the acquisition test, launched in the misses journey;
  failed-capture export in `native-comparison-baselines.sh`.
- CI schedules `e2e/distribution/**` on E2E shard 6 without a workflow change.
- Local after-measurement, macOS on AC, load average 2 to 5: E2E runner
  21.8 s and 11.8 s (test 14.8 s and 10.4 s; fixture 1.6 s, capture 4.6 s,
  comparison 4.8 s); misses 29.6 s and 32.2 s through `scripts/test.sh`
  against 22.4 s run directly before; 21 Node cases in 1.31 s, median 2.6 ms,
  p95 218 ms, maximum 220 ms, the five judgement cases above 100 ms. Family
  about 43 to 55 s against 66 to 70 s, with 4 sessions in place of 10.
- `native-comparison-baseline-reuse.sh` is removed, by the developer's
  approval after a harness safety check refused the implementing agent's
  compound removal command. The scripted host's `settings` fault went with
  its only user. `scripts/test-jobs.sh` schedules the acquisition,
  applicability and judgement tests and the misses journey; the E2E selector
  lists the one journey. The family proof and the E2E pass on the final tree.
- Hosted CI file timings against run 47464691067 are pending.

## Plan review

No separate slice-plan refinement was needed. Arm selection, post-run
comparison and the public launch each have an independent observable result
and share one acquisition decision. This review found no remaining
slice-specific concern.

## Execution complete

Product advice: no change to priorities. The replacement keeps a local family
saving with its E2E counted (about 43 to 55 s against 66 to 70 s, 4 sessions
for 10), smaller than the matrix's 66.5 s because
`native-comparison-baseline-misses.sh` now launches the explicit fresh pair.
[Verify native guidance outcomes from retained session evidence](../../seeds/SEED-464-optimize-distribution-test-feedback.md#verify-native-guidance-from-session-evidence)
can start from the public journey and `typecheck:evaluation`; its baseline for
the misses journey is about 8 s higher than the seed records. Hosted file
timings remain to be read from CI. Process review is deferred into wrap-up
with its Intent Coverage check.
