# Keep the Node group inside its run deadline

**Identity:** SEED-464#keep-the-node-group-inside-its-run-deadline

**Source:** [Keep the Node group inside its run deadline](../../seeds/SEED-464-optimize-distribution-test-feedback.md#keep-the-node-group-inside-its-run-deadline)

## Execution context

Story Branch Mode; checkout `codex/keep-the-node-group-inside-its-run-deadline`,
origin `refs/heads/main` integration, ordinary publication to the execution branch.
Publisher `dashboard-territory.local-open-dough`; agent Nao-chan. Take accepted
at `3453329e957c6aafb0a955c0fb1fca61c1d5f076` on both targets. Trunk claim CI
unobserved. Locked `npm ci` and `npm run --silent lint -- --authored` succeeded
in this checkout. CI source `terryyin/open-dough`, `ci.yml` (CI), push.
Observer `nao-chan-ac3f78c7`: `/tmp/dough-ci-501/watch-oTXdVs`, PID 46965,
stream session 53986, cell g21:4, observing the execution branch. Prior stream
stopped cleanly with no registered increments or unread events.

Slice 1 implementation was preserved uncommitted during the AC interruption.
Resumed 2026-12-10 at 22:28 +08 with AC restored and awake, 16 CPUs, load
3.92 and system-wide memory free 47%. The source freshness read at
`d3fbb41d88131f9fd3993b3acc1596c34b8d2069` was unchanged. Worker report is
in checkout-bound `open-dough/evidence/slice1-worker-report.md` with changed
paths, YAML semantic comparison, syntax checks, and the focused gate command.
First authored gate stopped before tests on one unused callback parameter;
removed it with destructuring, then the same gate exited 0 (run record
`open-dough/evidence/slice1-local-repair.log.run.json`). All 15 named files
(13 Node, 2 shell) were selected by `scripts/test-jobs.sh`. The slice clock
paused at 4.5 active minutes. Independent refactor review found no candidates;
no edits or renewed tests were needed. Hosted proof is recorded under Slice 1.

## Goal and scope

Give the Distribution Node group the selected 400-second absolute cutoff
and an eight-minute outer job timeout, with room for termination and report
retention. The ordinary workload, four runner slots, separate Shell group
(320 seconds, six-minute outer timeout), setup budget, per-file safety
deadline, failure reporting, and CI job count stay intact. No test suite
optimization, workload split, retry, or disabled timeout is in scope.
The goal is margin on the observed slow runner, not a guarantee against an
arbitrarily slow or failing host.

The ordinary run 48200231077 (read-only `gh run view` on 2026-12-09) ran
the Node suite from 00:55:15 to 00:58:34 UTC (199 s); the absolute epoch
step began at 00:55:03 UTC (12 s before the suite). At 1.75 times the test
step duration plus 12 s setup, it would take about 360 s from that epoch:
past 320 but below 400. Even with proportionately slower setup it would
take about 369 s. See the source's observed failed run and file sums.

## Architecture and decisions

- PFE: `.github/workflows/ci.yml` already shares the absolute deadline step
  between the two Distribution jobs and uses the same underlying
  `scripts/test.sh`, `scripts/test-run-deadline.bash` and
  `.github/actions/keep-distribution-reports/action.yml`. Keep these
  responsibilities; the runner and reports accept the epoch rather than
  hard-coding a duration. Use the existing reusable workflow pattern in
  `.github/workflows/browser-test-group.yml` to keep the Distribution
  group definition cohesive without a parallel runner.
- File-size decision: `ci.yml` is already 268 lines. Slice 1 owns its
  cohesive reorganization: extract only the two Distribution producer
  jobs into a single dedicated reusable workflow, keeping their job IDs
  as callers in `ci.yml`, one actual job each, and keeping unrelated
  jobs in place. Keep the common setup steps needed by the remaining
  jobs there, and the Distribution-specific setup, suite and retention
  together in the extracted workflow. Both workflows must meet the
  250-line limit. Preserve report names, CI proof producers and the
  timing reporter's historical group identity across the caller/callee
  job label; do not merge reports or add jobs. Existing CI proof tests
  and `scripts/ci-job-times.sh` consume these declarations and labels;
  adapt selectors at their existing boundary and cover the actual
  called workflow. Keep other job setup, gates and checks unchanged.
- Follow [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  by keeping a small cohesive outcome and proof. Follow
  [North Star — Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  test the actual workflow declarations, shell epoch calculation and runner;
  no new test-support wrappers or browser tests.
- Use the existing failure and publication gates. No Take or execution is
  authorized by this plan.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| The old deadline fails the observed workload, and 400 s supplies plausible margin. | Historical runs in the seed; the read-only `gh run view 48200231077 --json jobs` result above measures the consuming Node suite and same setup epoch, not just file sums. Run 48220090011 is the retained 540/590 cutoff failure; the read-only jobs query confirmed the deadline step began at 03:20:24 UTC and the suite failed at 03:25:45 (321 s), with the whole job failing at 03:25:50. The 360–369 s estimate is a projection, not a new hosted slow-runner result. |
| The two existing jobs currently receive the same absolute budget. | At preparation revision `4f1e74d39`, parsed the actual `ci.yml` YAML including aliases with Python PyYAML 6.0.3, selected each job's step whose name ends in `deadlines`, ran its literal `run` block with Homebrew Bash 5 and a temporary `GITHUB_ENV`, and read the emitted setup and run epochs. Each had a 140000 ms difference (180 and 320 s from the same recorded start) and outer timeout 6. This is shell arithmetic on absolute epochs, independent of runner speed. |
| Current report and cutoff consumers work before any change. | At `4f1e74d39`, `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES PATH=/opt/homebrew/bin:$PATH /opt/homebrew/bin/bash scripts/test.sh Distribution/tests/support/test-runner-deadline-cutoff.test.mjs Distribution/tests/support/test-runner-deadline-cutoff-proof.test.mjs Distribution/tests/support/ci-proof-declaration.test.mjs Distribution/tests/ci/distribution-ci-proof.test.mjs Distribution/tests/ci/ci-job-times.sh` exited 0. The real runner cutoff cases observe stopped running work and queued unfinished work, and replay fragments into the summary. Declaration and Distribution proof tests consume the actual group workflow and retention steps. The timing test consumes job-step names through the production timing report. |
| Hosted reusable-workflow expansion preserves separate producer identities and report retention. | The read-only jobs query for run 48220090011 reported the existing reusable job as `e2e / shard 1/6`, success, confirming the caller-prefixed label shape. The established browser group already calls a checked-in reusable workflow and publishes its fragments; the Distribution extraction uses that same GitHub mechanism, not a new service. The exact new called-job labels and artifact upload are naturally hosted-only; slice 1 first publishes the unchanged-deadline extraction and checks its actual hosted jobs, artifact/proof entries and timing report before proceeding. Stop if this probe disagrees with the plan. |

## Ordered slices

### 1. Distribution jobs share one cohesive workflow without changing their budgets

Type: Structure
Status: done

Structure: put both Distribution group job bodies behind one reusable workflow
with explicit group identity and case-report choice, using their current
320-second epoch and six-minute job cap for both. Keep the caller IDs and
their proof dependencies, report names, checkout history, setup sequence,
Node/cache budget, and effective suite/retention steps. Keep historical timing
group labels stable for the same logical group if GitHub prefixes the called
job name. The next slice can then vary only the Node group's budget.

Proof: exercise the actual caller/callee declaration and the Bash
deadline step (not a copied calculation) with each group, checking both
old values, setup epoch, outer cap, named suite and proof retention. Extend
the existing CI declaration, fragment replay and timing-report checks as
needed; follow the workflow through to its report action, exercising success
and failed/unfinished cases. No new support wrappers. When retaining the
timing history, test old direct job names and new reusable job names resolve
to the same group. Run the local gate, then have hosted CI confirm two
Distribution jobs, their group-specific file/case outcomes and timing
artifacts, no lost proof, and the timing reporter recognizes both. The
hosted observation is the probe: a different roster, lost report or
incompatible job name stops slice 2; settle it under the failure policy.

**Accepted Slice 1 evidence:** published progress `0296b44f26cc8133815c9bf11eb5ccd9428a23fd`
on the execution branch; exact hosted CI run 48569208832 attempt 1 succeeded.
Twelve jobs, including exactly `Distribution Shell Tests / tests` and
`Distribution Node Tests / tests`; both suite and report steps succeeded.
The actual artifact list includes both `test-times-distribution-*`, both
`ci-proof-fragments-distribution-*-1-attempt-1`, and the attempt summary.
A bounded read of the summary confirmed the revision and present part 1:
Shell 93/93 files passed; Node 593/593 files passed, 2653 cases passed,
0 failed, 3 other. `scripts/test-jobs.sh` with each actual group setting
selected exactly the reported 93 and 593 file paths (sorted diff empty).
The hosted jobs JSON replayed through the production `scripts/ci-job-times.sh`
using the existing read-only gh stand-in boundary: one logical group each,
Node 229 s from job start (91 s headroom), Shell 211 s (109 s headroom),
both displayed 320 s. No lost reports, no extra jobs.

The installed optimization lead reader rejects group IDs as filesystem path
prefixes on both this run and historical baseline `f60e61c8a` (run
48200231077 attempt 1); identical `entries[3].evidence[0].files[0].path is not
a relative path inside distribution-shell` diagnosis. This mismatch
predates the extraction. The installed release 0.3.122 lacks `sourceRoot`
validation and scope handling already implemented in source by `138387a1f`.
The current source reader accepted this exact summary with 686 timed files
and 2656 Node cases (case durations absent as before). Exact retained summary
and independent selection comparison establish artifact preservation; no
new product correction is needed, and no release/installation is in scope. Evidence files remain in checkout-bound
`open-dough/evidence/slice1-hosted-*` and `*-selected.txt`/`*-reported.txt`.

### 2. Slow Node runners get margin while hangs still report

Type: Behavior
Status: done

Behavior: the same selected Node workload and a runner taking 1.75 times
ordinary test time → CI establishes the run epoch → ordinary and slow
completing work has up to 400 s, rather than 320 s, to finish from that
epoch; Node outer timeout is eight minutes so self-stop and uploads
precede cancellation. Shell remains 320 s/six minutes. A hanging check
still fails, is named and leaves diagnostic proof; no test or setup failure
is turned green.

Proof: extend the declaration-driven check to execute the actual expanded
deadline step and assert the emitted Node setup/run interval grows from
140000 to 220000 ms with the 180 s setup budget unchanged; Shell's interval
and outer timeout remain unchanged. Assert the displayed deadline matches
the actual budget and Node's cap leaves at least the old 40 s report margin.
Using the declared epoch and the measured 199 s test step and 12 s setup
from run 48200231077, exercise the projected slow finish between the old and
new deadline (deterministic arithmetic, not a wall-clock sleep). Demonstrate
that reverting the Node budget alone makes the check fail.

Use the existing real runner cutoff and Node per-file deadline checks with
controlled expiry (not a 400-second wait) to preserve termination, named
failed/unfinished outcomes and report replay. If the existing group cutoff
fixture does not reach Node, add a focused Node hang case using the existing
Node hang fixture, asserting named timeout and failed/unfinished report
rather than adding a wrapper. Update the deadline description in the runner
comment and existing verification/settings descriptions so they no longer
claim both group budgets are 320 s. Run the local gate and read the accepted
revision's hosted CI Node and Shell terminal evidence and retained reports.
Report measured new headroom separately from the slow-run projection; do not
require another unusually slow production runner or claim that a normal
green run proves that condition.

**Accepted local Slice 2 proof:** `open-dough/evidence/slice2-worker-report.md`
and `slice2-local.log.run.json` at base `430dfe875f9f7be847c8226dc758e3e9d850fe63`;
15 unfiltered named checks with authored lint/typechecks passed under AC and
caffeinate. Actual Bash emitted the same 180 s setup epoch, Shell 320 s
(140000 ms interval), Node 400 s (220000 ms interval), and correct step
names/6- and 8-minute caps. Controlled expiry of a running Node hang with
one queued Node check failed and named both, ended the hanging PID, recorded
failed/unfinished outcomes with timing only for the started work; actual
Node fragment and summary replay retained present file part, missing case
part, and exact failed/other files. The original per-file safety proof passed.
Both actual selected file lists match Slice 1 exactly (93 Shell, 593 Node).

At 12 s setup and 199 s tests × 1.75, projected finish is 360.25 s from the
epoch (40.25 past old cutoff, 39.75 inside new); with proportionately slower
setup 369.25 s (30.75 inside new). These are projections. Runner's Node cap
leaves 80 s after cutoff; Shell remains 40 s. Independent refactor separated
Node projection into its own named test, consolidated documentation, and
renewed authored lint and focused budget proof (`slice2-refactor-local.log`,
exit 0). Scratch copy reverting only Node run-seconds to 320 (outer cap still
8 min) failed both exact emitted deadline and projected-finish assertions,
Shell passed (`slice2-refactor-old-budget.log`, expected exit 1). Other gate
boundaries unchanged; no duplicate run needed. Slice clock paused at 5.8
active minutes.

**Accepted hosted Slice 2 evidence:** progress `7c2af5d1e0735b2b621ffc3c53b71c22b15b6679`,
exact run 48573690996 attempt 1 succeeded (12 jobs). Node epoch started
14:56:00 UTC, suite 14:56:10–14:59:28 (198 s), report retention completed
14:59:32: observed 208 s to suite finish, **192 s remaining** before the
400 s epoch cutoff (188 s after retention). Shell epoch 14:56:12, suite
14:56:21–14:59:56 (215 s), reports finished 14:59:58: 224 s to suite finish,
**96 s remaining** before 320 s. Both hosted deadline step labels reflect
their budgets, both suites and report actions succeeded, separate times,
fragments and summary retained. Exact summary has present part 1 for Shell
93/93 passed files, Node 593/593 passed files and 2655 passed/0 failed/3 other
cases; exact sorted path comparisons with Slice 1 selection are empty.
Current source lead reader accepts this exact attempt (686 timed files,
2658 untimed Node cases); no proof loss. This is a normal run, not direct
measurement of an unusually slow runner. Observed headroom and the
360.25–369.25 s historical projection are separate evidence.

## Execution complete

Product advice: no change. Aggregate implementation and proof cover the
selected outcome without increased job count, workload split or weakened
failure semantics. Separate sourceRoot-aware proof reading is already
implemented in source; installed older release guidance is not a new
correction. No E2E test change; workflow declarations and real runner/action
replay are the relevant boundaries. The current direction and backlog
priorities remain supported. Process review remains selected and deferred to
wrap-up for the configured targeted Intent Coverage check of the relocated
Node case-report assertion.

## Story obligations

### G1. Hosted lead reader rejects Distribution group IDs
Reported: slice 1 — "The installed optimization lead reader rejects group IDs as filesystem path prefixes on both this run and historical baseline."
Story clause: "the same test selection, job count, proof artifacts and failure semantics."
Disposition: proved by slice 1: exact run 48569208832 attempt 1; separate timing and fragment artifacts, expected summary units and complete part 1, and exact selected/reported paths for both groups establish preserved proof. The installed reader rejects the historical baseline too; the current source reader with the already-delivered sourceRoot support accepts the exact hosted summary.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| One job per Distribution group, same selected workload and CI proof/diagnostics | 1, preserve in 2 | Actual reusable workflow declaration, runner/fragment replay, hosted jobs and artifacts; timing report recognizes both groups |
| Node has margin for the measured 1.75x slow-runner example | 2 | Executed actual deadline script/outer cap, measured-time projection, scratch revert fails; accepted CI evidence |
| Shell cutoff, setup and per-file safety bounds unchanged | 1, 2 | Executed deadline script for both groups; unchanged runner checks |
| A hung Node file fails with named diagnostic and retained proof | 2 | Real Node per-file and absolute cutoff/replay proof; outer cap and retention checks |

## Local gate

Apply [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md)
before test edits. Run from the execution checkout following authored format
and lint, with Homebrew Bash 5 on this macOS host. The focused proof is:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/test-runner-deadline.test.mjs Distribution/tests/support/test-runner-deadline-cutoff.test.mjs Distribution/tests/support/test-runner-deadline-cutoff-proof.test.mjs Distribution/tests/support/ci-proof-declaration.test.mjs Distribution/tests/support/ci-proof-actions.test.mjs Distribution/tests/ci/distribution-ci-proof.test.mjs Distribution/tests/ci/ci-job-times.sh Distribution/tests/ci/ci-container-workflow.sh Distribution/tests/support/browser-group-shards.test.mjs Distribution/tests/support/dashboard-declared-shards.test.mjs Distribution/tests/support/distribution-workflow-budget.test.mjs Distribution/tests/support/ci-runner-checks.test.mjs Distribution/tests/support/ci-browser-groups.test.mjs Distribution/tests/support/ci-lint-job.test.mjs Distribution/tests/support/ci-proof-frontend-report.test.mjs
```

Add the focused workflow budget case to that command if a separate file is
needed. CI-container and browser declaration checks are included because the
shared workflow and job roster are edited; the whole suite is not a local
gate for this configuration-only change. Run long macOS checks on AC power
on a fully awake machine under `caffeinate -s -i`; assess host conditions
before launch. Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Plan review

Refinement not needed: one cohesive Structure slice for the existing
oversized workflow immediately enables one independently evaluable Behavior.
The Structure's hosted observation is a bounded early probe; it precedes
the budget change. No remaining slice-specific concern outside that probe.
