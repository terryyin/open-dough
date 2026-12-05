# Run Distribution tests in one fast CI job

**Identity:** SEED-464#merge-distribution-tests-into-one-ci-job

**Source:** [Run Distribution tests in one fast CI job](../../seeds/SEED-464-optimize-distribution-test-feedback.md#merge-distribution-tests-into-one-ci-job)

## Goal and scope

Run every retained Distribution check once in one standard `ubuntu-24.04`
job with parallel workers. Retain complete file, timing, and Node case proof
and make failed checks visible. Reduce the Distribution verdict's wall time
relative to the current three-shard layout and keep reserve below the cutoff.
Other work owns test-family optimization. This plan keeps the existing runner
size, deadlines, and browser job layout.

## Baseline and condition for taking the story

Five successful main runs from 2026-12-04, attempt 1. Distribution wall time
starts at the first Distribution job's `created_at` and ends at the last
Distribution job's `completed_at`. It includes runner wait, setup, execution,
and report upload. Whole-workflow wall time uses the same calculation across
all jobs and provides context for the Distribution result.

| Main CI run | Summed Distribution file seconds | Distribution wall seconds | Whole CI wall seconds |
| --- | ---: | ---: | ---: |
| [47319107104](https://github.com/terryyin/open-dough/actions/runs/47319107104) | 2,462 | 300 | 413 |
| [47334311132](https://github.com/terryyin/open-dough/actions/runs/47334311132) | 2,375 | 287 | 452 |
| [47352509136](https://github.com/terryyin/open-dough/actions/runs/47352509136) | 1,899 | 196 | 383 |
| [47363937314](https://github.com/terryyin/open-dough/actions/runs/47363937314) | 2,222 | 286 | 449 |
| [47367365027](https://github.com/terryyin/open-dough/actions/runs/47367365027) | 2,608 | 289 | 397 |

The Distribution wall-time median is 287 s. File time is the sum of
`files[].durationMs` across the three `distribution-file-*.json` reports in the
`ci-proof-fragments-distribution-tests-*-attempt-1` artifacts. Job and step times
come from `gh api 'repos/{owner}/{repo}/actions/runs/<run>/attempts/1/jobs?per_page=100'`.
`bash scripts/ci-job-times.sh` measured 189–294 s from job start to suite end
over ten successful main runs, and projected 277–430 s for two jobs against
the 320 s suite cutoff. At four workers even the lightest observed suite's
summed times project to about 475 s for the test step alone. The earlier
800 s summed estimate is a planning guide.

After separate optimizations land, review five comparable successful
three-shard runs on the optimized workload before taking this story. Estimate
the one-job suite step using each run's summed file time and observed four
worker slots. For each run, add the largest observed combined queue, setup,
and upload time among the three jobs to estimate Distribution wall time. Add
the largest setup time measured from the deadline-setting step to estimate
suite end against the cutoff. Proceed only when the median projected wall
time beats 287 s and the slowest projected suite end leaves at least the
projected suite-end spread below the 320 s cutoff. Cite the run IDs and
calculations and reassess readiness. Slice 2 measures actual one-shard wall
time and reserve. The known 1,899–2,608 s workload fails the screen. After the
Git-heavy, browser-free and managed-delivery stories closed, main runs
47450037321 to 47464691067 still summed 1,766–2,170 s with Distribution wall
times of 198–272 s. Main runs 47524350026 and 47527395597 on 2026-12-05,
after the saved-baseline, payload-installation and hook-registration stories
closed, summed 1,937 s and 1,909 s over 660 files with Distribution wall
times of 218 s and 208 s. The remaining reduction belongs to the Taken
[SEED-464](../../seeds/SEED-464-optimize-distribution-test-feedback.md)
family stories and to
[removing redundant Distribution checks](../../seeds/SEED-464-optimize-distribution-test-feedback.md#remove-redundant-distribution-checks).

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| One shard can use the existing selector and keep the full set. | In the preparation worktree at `6643f301e` with Node 24.21.0 and Homebrew Bash 5, `CI=true OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh` scheduled 648 checks. The three shares selected 262, 265 and 121 distinct checks, with their union equal to the unsplit set. A temporary workflow with `share: [1]` and no `include` rules made `OPEN_DOUGH_TEST_SPLIT=1/1` produce the identical ordered listing. Repeat against the optimized checkout. |
| The existing report actions accept one declared part. | In the same temporary workflow, both Distribution summary counts were set to one. The existing `ci-proof-declaration.test.mjs` and `ci-runner-checks.test.mjs` passed. The real Distribution proof replay failed at `ci-proof-summary: part is greater than of` because its fixed fixture still emitted three parts. All eight baseline cases across the three focused files passed after restoring the workflow. Slice 1 adapts the replay and observes the one-part result. |
| The optimized selection is fast enough on one hosted runner. | The five samples above measure the current workload and leave this premise unsatisfied. The pre-Take review uses optimized hosted timings. Slice 2 reaches the full candidate on the hosted four-CPU runner. |

## Ordered slices

### 1. Run and report the full suite as one Distribution shard

Type: Behavior
Status: planned

Keep the `distribution-tests` workflow job and its one-element `share: [1]`
matrix. Remove the pattern includes and set both Distribution summary counts
to one. Reuse the existing `1/1` selector, `scripts/test.sh` CPU-based
parallelism, and `keep-distribution-reports` publisher. Preserve the report
upload after a suite failure. Keep the general share behavior for existing
consumers and align the workflow-specific instructions with `1/1`.

Compare the exact NUL-delimited `scripts/test-jobs.sh` listings for `1/1` and
unsplit discovery at the optimized revision. Update the maintained
`test-runner-selection.sh` test to follow the actual workflow declaration.
Update `distribution-ci-proof.test.mjs` to replay the one-part report through
the real runner and summary action. Keep proof of passing, failing and other
Node cases, shell file outcomes, missing case evidence for a malformed Node
report, and the independent file timings. Use separate attempts where a
missing case report would obscure the complete case assertion. Confirm the
changed assertions distinguish a stale file or case part count.

Focused proof, using Bash 5 on `PATH` and the repo's locked dependencies:

```sh
npm run --silent lint -- --authored && bash scripts/test.sh \
  Distribution/tests/test-runner/test-runner-selection.sh \
  Distribution/tests/test-runner/test-runner-split.sh \
  Distribution/tests/ci/distribution-ci-proof.test.mjs \
  Distribution/tests/support/ci-proof-declaration.test.mjs \
  Distribution/tests/support/ci-proof-actions.test.mjs \
  Distribution/tests/support/ci-runner-checks.test.mjs
```

### 2. Verify hosted timing and proof before landing

Type: Behavior
Status: planned

Use Story Branch Mode so the candidate runs against the existing hosted
workflow on the isolated story branch before trunk changes. Obtain five
comparable runs of one candidate SHA, counting its push run if equivalent
and using `bash scripts/ci-repeat.sh <remaining-runs> <story-branch>` for the
remaining runs. Use the same standard runner class and deadline, and record
the run IDs, runner size, job and step timestamps, and revision-named proof.
Verify one successful Distribution job per run. Compare each attempt's file
paths against the full discovered set, with timings and complete Node case
evidence for the candidate revision.

Require median Distribution wall time below the 287 s baseline. Measure
each suite's end relative to the step that sets the 320 s cutoff. Require the
headroom from the slowest run to be at least the observed spread of suite-end
times, using the reserve criterion from `scripts/ci-job-times.sh`. Keep the
full-workflow times alongside the result. If the candidate misses the speed
or reserve requirement, retain the evidence and stop before trunk integration
so optimization can continue with the three-shard layout.

## Proof map

| Promise | Owning slice and observation |
| --- | --- |
| All retained checks run once with parallel workers in one job | Slice 1 matches the full selection and keeps the CPU-based worker count. Slice 2 observes actual hosted outcomes for that selection. |
| CI proof retains file and case outcomes and file timings, including failed runs | Slice 1 replays the declared actions after successful and unsuccessful checks. Slice 2 verifies the real hosted summary and timing artifacts at the candidate SHA. |
| Faster Distribution verdict and deadline reserve | Slice 2 compares hosted job and step times against the baseline. A miss keeps the candidate off trunk. |

## Current decisions

- Start with test-family optimization and keep the three shards until a
  measured one-shard candidate satisfies the acceptance examples.
- Reuse the existing workflow, runner, report composer, and CI repetition
  script. The one-part shape avoids a new runner or proof route.
- Keep browser runs and browser tests on their existing paths, following
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  where those paths meet the Distribution workflow. Apply
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) before
  changing the Node and shell proof sources, as required by AGENTS.md.
- Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Run `npm run --silent format` before committing. Run long local macOS
  checks on AC power with `caffeinate -s -i`, as required by AGENTS.md.
  The hosted candidate supplies the complete-suite proof.

## Concern evidence

Slice-plan refinement was unnecessary. One slice owns selection and reports,
and one owns the hosted verdict. The timing premise remains open until the
optimized workload passes the pre-Take review. The hosted acceptance result
remains slice 2's responsibility.
