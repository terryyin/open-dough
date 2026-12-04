---
id: SEED-464
status: active
planted: 2026-12-04
planted_during: Terry requested faster, browser-free Distribution tests with selective E2E coverage
trigger_when: selected from the product backlog
scope: three stories covering Git-heavy checks, browser removal, and one fast CI job
---

# SEED-464 — Optimize Distribution test feedback

Maintainers should get fast feedback from mostly focused Node unit tests in
the Distribution suite. Keep representative product workflows that need
real component interactions in E2E Test, where maintainers can find and run
them as Distribution journeys.

The five successful main CI runs inspected on 2026-12-04 each timed about
650 check files across three Distribution shards. The available test steps
took roughly 2½–4¼ minutes per shard. The two baseline-comparison checks
each took about 50 seconds, and `dough-execute-plan` accounted for the
largest group of summed file durations. Use the retained
[test timing artifacts](https://github.com/terryyin/open-dough/actions/runs/47235990611#artifacts)
and [CI step timings](https://github.com/terryyin/open-dough/actions/runs/47230974916)
as starting evidence. Establish a comparable baseline for each selected scope.

<a id="speed-up-git-heavy-distribution-checks"></a>

### Speed up Git-heavy Distribution checks

**Identity:** SEED-464#speed-up-git-heavy-distribution-checks
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/971-speed-up-git-heavy-distribution-checks/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"a1337d5fb5714c6526f1c357ed79d1eb3abe4e95d4e42b08cfd7b9c8193ed203","plan":"ce96ebf7adff49deff675e17c3571a16eaf1bbf7090dc1cdaed5e0c6555588c3"}}
```

#### Goal

Maintainers get measurably faster CI feedback from the slowest Git-heavy
Distribution checks while retaining proof of distinct Git and product behavior.

#### Scope

- Start from CI timings and identify repeated repository, worktree,
  installation, and history setup in the slowest Git-heavy families.
  Review what each case protects. Remove overlapping cases when surviving
  proof detects the same regression, then shrink the retained examples to
  the fewest meaningful files, commits, refs, and records.
- Apply the approaches measured in the
  [backend optimization record](https://github.com/terryyin/open-dough/blob/56794aae0c51f37f81e9d37e2d22df5870d014d1/.planning/slice-plans/969-speed-up-dashboard-backend-tests/PLAN.md#learnings).
  Exercise decisions directly over small prepared state when possible.
  Keep representative real Git checks for behavior such as actual history,
  ref updates, worktree isolation, and transport.
- Evaluate reuse of immutable starting history or fixture data as a measured
  experiment. Give mutating cases private writable state and keep reuse only
  when repeat and parallel runs demonstrate independence and a timing gain.
  Prefer the existing MakeMe convention where selected.

#### Key examples

- Baseline-comparison decision variants use the smallest sufficient saved
  evidence. A distinct real-history example still catches a Git regression.
- Two concurrent cases can start from the same immutable fixture and mutate
  their own state. Neither case changes the other's refs, files, or results.
- Comparable CI timings show lower elapsed time for the targeted checks.
  The comparison identifies the cases removed and the proof that covers
  their behavior.

<a id="run-distribution-tests-without-playwright-or-chromium"></a>

### Run Distribution tests without Playwright or Chromium

**Identity:** SEED-464#run-distribution-tests-without-playwright-or-chromium

#### Goal

Maintainers can run the whole Distribution suite locally and in CI without
Playwright or Chromium. A small set of representative Distribution workflows
remains discoverable under `e2e/distribution/`.

#### Scope

- Inventory Playwright imports, invocations, browser launches, and setup
  requirements reached by both Distribution test roots. Move only journeys
  whose outcomes need the real components into the new E2E feature folder.
  Use the [project's E2E conventions](../../e2e/README.md) and the installed
  MakeMe and page-object conventions where selected.
- Convert behavior that one component owns into direct Node unit tests at
  the owning production boundary, using the
  [shared test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary).
  Remove duplicate cases after the replacement proof passes. Move and verify
  representative journeys incrementally as their Distribution checks retire.
- Remove Playwright and Chromium from the full Distribution test execution
  path and drop its Chromium setup and cache steps. Keep the new feature
  folder discoverable through the normal E2E command and CI producer.

#### Key examples

- The complete Distribution suite passes in an environment with Playwright
  unavailable and Chromium uninstalled. Its CI job needs neither to run.
- A representative Distribution journey runs through the ordinary E2E
  entry point and reports under `e2e/distribution/`. Its owning component's
  detailed cases run directly in Node.

<a id="run-distribution-tests-in-one-fast-ci-job"></a>

### Run Distribution tests in one fast CI job

**Identity:** SEED-464#run-distribution-tests-in-one-fast-ci-job

#### Goal

Maintainers get the complete Distribution result from one standard CI job
that finishes materially sooner than the current three-shard test path,
with reliable headroom below its deadline.

#### Scope

- Measure the remaining browser-free suite. Reduce the biggest remaining
  costs, such as repeated process startup, fixture setup, or duplicated
  coverage. Favor direct unit tests, small examples, and isolated fixture
  reuse where the measurements and behavior support them.
- Replace the three-way Distribution matrix with one CI job that runs
  the full selection. Keep outcomes and timings available to CI proof.
  Compare repeated runs on equivalent hosted runners, including job setup,
  and record the speed and deadline headroom.

#### Key examples

- One standard hosted job discovers every retained Distribution check,
  passes consistently, and publishes complete proof for the suite.
- Repeated runs show the single job delivers faster feedback than the
  three-shard baseline, with enough headroom for ordinary CI variation.
