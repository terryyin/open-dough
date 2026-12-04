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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/972-run-distribution-tests-without-playwright-or-chromium/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"310445105c64ca371bde6092bb1cc7b02814da5d7e3d1d2c88140f27354f2c90","plan":"2bbb21781d97a221ea35cdb6fc068513833411bc3a3ba384df186d6e794eb627"}}
```

#### Goal

Maintainers can run the whole Distribution suite locally and in CI without
relying on Playwright or Chromium. Representative Distribution workflows are
discoverable under `e2e/distribution/`, so a maintainer can find browser proof
without paying for it in the ordinary Distribution run.

#### Scope

- Cover both test roots selected by `npm test`, including child commands and
  workspaces materialized by checks. Keep directly observable rules in Node
  at their owning boundary under the
  [test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary).
  A browser prerequisite check may still exercise its own controlled fixture.
- Keep one real E2E runner admission check with the E2E runner's own tests.
  Put the launch-command evaluation's representative browser journey in
  `e2e/distribution/` and carry forward its macOS sandbox observations. Keep
  the pinned evaluation input and the explicit native evaluation entry point.
  Use the [E2E conventions](../../e2e/README.md) and apply MakeMe and page
  objects where selected. Retire old coverage as its replacement passes.
- Remove Chromium cache and setup from the Distribution CI job and the
  Distribution mode of its diagnostic container. Keep the existing E2E CI
  producer responsible for browser proof. The shared repository lockfile
  still supplies browser consumers. Git-heavy case optimization and CI
  job consolidation belong to the sibling stories.
- Run long local macOS proof on AC power while fully awake under
  `caffeinate -s -i` as required by AGENTS.md.

#### Key examples

- With neither Playwright nor Chromium available to the test process or its
  children, `npm test` passes across both Distribution roots. Each hosted
  share runs and reports without acquiring Chromium.
- With the pinned launch-command fixture, `npm run test:e2e -- distribution/`
  reports the representative journey under `e2e/distribution/`. It observes
  the launch-argument failure in the starting state and passing outcomes with
  the protective reference. On macOS the sandbox proof reaches the protected
  environment. The detailed classification and assessment cases run without
  Playwright alongside the other Distribution checks.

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
