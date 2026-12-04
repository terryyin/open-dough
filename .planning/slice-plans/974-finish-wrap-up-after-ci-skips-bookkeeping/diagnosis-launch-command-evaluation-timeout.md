# Diagnosis: launch-command-evaluation-timeout

## Signature

CI run 47290665667 attempt 1, SHA eecd5f28, job `e2e / shard 6/6`
(144898015294), step "Run the group's browser tests":
`e2e/distribution/launch-command-evaluation.spec.ts:84 › the launch-command
evaluation distinguishes the five-argument failure from the protective
reference (timedOut)`, "Test timeout of 120000ms exceeded." Only failure in the
shard. Artifacts: `e2e-failure-output-6` (trace, `historical/` reports),
`e2e-times-6` (120.0 s for the spec).

## Attribution

- eecd5f28 renames `dashboard/server/ciWorkflowPathPolicy.mjs` to
  `Distribution/src/skills/dough-execute-plan/scripts/ci-workflow-path-policy.mjs`
  and updates two imports. The evaluation checks out pinned revision
  `4b75c288` and installs the current payload: one renamed small script; the
  measured time goes to npm ci and four nested Playwright runs. The change does
  not touch the failing code path's cost.
- CI times for this spec (`e2e-times-*` artifacts, last 25 ci.yml runs):
  72.9, 73.3, 74.4, 74.5, 75.8, 93.5 (main 47288664591), 102.9, 120.0 (this
  run, timed out). Pre-existing: the spec uses 61-86 % of its 120 s budget on
  green runs, with 30 s spread.

## Failed run phase timings (from the historical reports)

Test start about 07:40:32.6 (timeout 07:42:32.7). Materialize (fetch pinned
revision, npm ci, environment) to 07:40:51.5 (~19 s); backend-turn-1 24.8 s;
e2e-turn-1 26.1 s; backend-turn-2 17.6 s; e2e-turn-2 22.1 s, ended
07:42:29.6. All four reports have the expected counts (28/0, 0/4, 28/0, 4/0):
the observer finished its work; cleanup and return ran into the deadline.

## Hypotheses

1. H1 (leading): budget defect. Four nested Playwright runs (4 inner workers
   each) share the CI runner with the outer shard's workers; their time varies
   with co-scheduled outer tests. The 120 s budget lacks headroom for the
   measured distribution. Not caused by eecd5f28.
2. H2: eecd5f28 enlarges the evaluation's work. Refuted by inspection: the
   case installs the payload once; a rename keeps the file count, and no phase
   of the failed run is out of line with the inner suites' own durations.

## Experiments

- E1: one local run of the failing case on this checkout (load ~1.5/16 cores)
  to measure local duration relative to the budget. Hypothesis: local time is
  well under 120 s with low load, matching CI's lower band. Stopping count: 1.
  Result: pass, 68 s wall including Playwright startup (run record
  `ci-repair-e1.log.run.json`, load 1.55/16 cores). Local uncontended time is
  about half the budget; CI's lower band is 73 s.
- E2: forced contention reproduction before any fix: the same command while
  32 `yes` CPU burners (2x the 16 cores) run, bounded to 240 s. Hypothesis:
  under contention comparable to a busy CI shard the case exceeds 120 s and
  times out with the CI signature. Stopping count: 1.
  Result: invalid as a contention test: `timeout` is absent on this macOS, so
  no burner ran. The run passed in 34 s wall (warm caches; E1's 68 s was the
  first run after a cold npm cache). Counts as an uncontended local sample.
- E2b: E2 repeated with burners started as plain background `yes` processes
  and killed after the run. Same hypothesis. Stopping count: 1.
  Result: pass in 66 s wall at load 34.5/16 cores (`ci-repair-e2b.log.run.json`).
  Local CPU contention alone does not reproduce the timeout: local cases fetch
  the pinned revision from the local clone and reuse a warm npm cache, while
  CI fetches it from GitHub and runs npm ci cold on slower cores.

- E3: cold npm cache (npm_config_cache set to a fresh empty directory) plus
  32 CPU burners, to emulate CI's cold npm ci on contended cores.
  Hypothesis: the case exceeds 120 s. Stopping count: 1.
  Result: pass in 79 s wall at load 36/16 (`ci-repair-e3.log.run.json`). Not
  reproduced; the remaining CI-only factors are the GitHub fetch of the pinned
  revision and the slower CI cores.

## Environments ruled out

- macOS local, 16 cores: 4 runs, 0 timeouts (68 s cold, 34 s warm idle, 66 s
  at 2x CPU oversubscription, 79 s cold npm cache at 2x oversubscription).

## Temporary edits and parked changes

None in the tracked tree besides this record. The coordinator's slice-2 work is
parked in its stash, untouched.

## Unrelated defects

None found.

## State after round 1

- Round 1; slice clock cumulative active minutes at close: see report (about 6
  on the clock, which excludes run time; about 20 wall minutes).
- Leading hypothesis: H1, a pre-existing budget defect (CI times 73-120 s
  against a 120 s budget; the failed run's four nested suites all completed
  with the expected counts by 07:42:29.6, three seconds before the deadline,
  with no phase out of line). H2 (eecd5f28 enlarges the work) refuted by
  inspection and phase timings.
- No fail-before reproduction yet, so the cause is not confirmed and no fix
  is applied.
- Next discriminating experiment (different kind: CI-side reproduction): a
  probe in a separate workflow file running this spec alone and beside the
  rest of e2e shard 6 on ubuntu-latest, several times, recording per-phase
  times (materialize, npm ci, each turn). A probe over 120 s with
  materialize/npm ci or nested-suite inflation confirms H1 and is the fix's
  fail-before proof.
- Candidate fixes once confirmed (design judgment for the coordinator):
  (a) split the ordinary case into one test per turn so each installs once
  and runs one turn, keeping 120 s with ~50 % headroom at the observed worst
  case (+~20 s total CI CPU); or (b) raise the in-test override to 180 s,
  which AGENTS.md allows inside the individual test when essential.

## Decision and fix (coordinator)

The coordinator accepted the CI evidence: the failed run 47290665667 is the
fail-before evidence, beside the history of 73-103 s passing runs and the
120 s failure in which all four nested suites completed. The coordinator chose
fix (a) with no probe workflow. The CI run of the repair commit is the
confirming observation. The fix ran on slice clock
`ci-repair-launch-command-evaluation`.

- `e2e/distribution/launch-command-evaluation.bash` takes an optional third
  argument that selects the turns (`1 2` by default). Turn 2 applies the
  protective diff to a freshly installed workspace.
- In `e2e/distribution/launch-command-evaluation.spec.ts`, the ordinary case
  is now two independent tests: turn 1 (backend 28/0 with source unchanged,
  browser 0/4 with "Received length: 5") and turn 2 (source changed, backend
  28/0, e2e 4/0). Each has its own outputPath and install, and keeps the
  existing 120 s override inside the test.
- The macOS sandbox case is unchanged and still runs `1 2`. It runs only on
  darwin, so CI's Linux shards never run it. It took 32 s locally.
- Projected CI worst case from the failed run's phases (about 19 s
  materialize plus its turn's suites): turn 1 about 70-75 s, turn 2 about
  59 s, both against 120 s.
- Proof `ci-repair-fix-1` (lint and the whole spec, load ~10/16) passed with
  3 tests in 108 s wall. Per test: turn 1 23.4 s, turn 2 19.9 s, sandbox
  31.9 s. The unsplit baselines were 34 s (E2, warm) and 68 s (E1, cold).
