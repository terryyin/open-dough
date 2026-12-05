---
id: SEED-464
status: active
planted: 2026-12-04
planted_during: Terry requested faster, browser-free Distribution tests with selective E2E coverage
trigger_when: selected from the product backlog
scope: stories covering Git-heavy checks, browser removal, family test-time cuts, and one fast CI job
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
The closed Git-heavy story found that fixture reuse pays only when
`scripts/test.sh` gives its jobs a shared run directory or a cache survives
across runs. Each of the nine users of `native-comparison-pair-fixture.sh`
builds it once (about 5 s), so a once-per-run template cannot beat one build
per file.

Three-shard baseline after the two closed stories (main, 2026-12-04):

- Six successful runs from 47272002424 to 47334311132: the slowest
  Distribution job took 209–297 s (median about 270 s). Job setup before
  the suite step takes about 20 s.
- Run 47334311132 (`e6e0399a4`) timed 648 files whose durations sum to
  2,376 s (shards 1,019 s, 805 s, 553 s). With four job slots, each
  suite step took about a quarter of its shard's sum. The largest
  groups are `tests/skills/dough-execute-plan` (826 s),
  `native-guidance-checks` (211 s), `delivery-evidence` (192 s),
  `dough-story-wrap-up` (185 s), and `git-publication` (159 s). Within
  `dough-execute-plan`, `execution-increment-managed-delivery*` files sum
  to 147 s and `workspace-publication-startup*` files to 95 s.
- One four-vCPU job running that suite needs about 600 s for its test
  step. Three sampled heavy `.test.mjs` files used 40–70 % of their wall
  time as CPU locally (load about 12), so extra job slots recover only
  part of it. One job beats the three shards only once the summed file
  time falls to about 800 s.

<a id="remove-redundant-distribution-checks"></a>

### Remove redundant Distribution checks

**Identity:** SEED-464#remove-redundant-distribution-checks
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

#### Goal

Maintainers maintain fewer Distribution checks, each rule owned by one
check, and get the Distribution verdict sooner. This cuts the summed file
time toward the roughly 800 s that
[one fast CI job](#merge-distribution-tests-into-one-ci-job) needs.

#### Scope

- Start with the largest family, `Distribution/tests/skills/dough-execute-plan`
  (500–556 s of summed file time in main runs 47450037321 and 47464691067).
  Continue into the next largest families,
  `Distribution/evaluation/tests/native-guidance-checks`, `git-publication`,
  `delivery-evidence`, and `Distribution/tests/installation`, while
  redundancy remains.
- Remove or merge checks whose behavior another retained check already
  proves. For each removal, name the surviving check that proves the same
  rule. Removing redundancy keeps every protected behavior.
- Measure the gain on the touched families with focused runs and on hosted
  CI with summed `files[].durationMs` across comparable main runs. Five
  successful main runs from 47450037321 to 47464691067 sum to 1,766–2,170 s
  (median about 2,018 s) over 649–660 files.
- This story leaves the CI job layout unchanged.

#### Key examples

- Two `dough-execute-plan` files start the same managed delivery and assert
  the same publication outcome. One retained file owns that outcome, and the
  other file keeps only the cases it alone proves or is removed.
- A guidance check repeats what an installation check already asserts on the
  same installed files. The installation check keeps the assertion, and the
  guidance check drops it.
- After the change lands, comparable main runs show lower summed Distribution
  file time than the recorded baseline. The removal list names a surviving
  check for every removed one.

<a id="merge-distribution-tests-into-one-ci-job"></a>

### Run Distribution tests in one fast CI job

**Identity:** SEED-464#merge-distribution-tests-into-one-ci-job
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/979-run-distribution-tests-in-one-fast-ci-job/PLAN.md","assessment":"not-ready","reasons":["Main runs 47450037321 to 47464691067 sum 1,766–2,170 s of Distribution file time, far above the roughly 800 s one shard needs. Removing redundant Distribution checks must land, and five comparable three-shard runs must pass the plan's pre-Take speed and deadline-reserve screen."],"basis":{"document":"ad884839fedc5d4b982bc22556349a144cf24d974c4ffeb30e82b93ec961154e","plan":"738aae9905b05f628d4083a685f1b6d2fe566f548261009ed75139f95ca7e204"}}
```

#### Goal

Maintainers get the complete Distribution verdict from one standard hosted CI
job. The job runs all retained checks in parallel and returns the verdict
sooner than the current three-shard Distribution path, with reserve for
ordinary runner variation.

#### Scope

- Keep the three shards while
  [removing redundant Distribution checks](#remove-redundant-distribution-checks)
  cuts test time and preserves the behaviors those checks protect. Take this story once comparable
  hosted timings show that the workload can plausibly meet the one-job target.
- Configure a single Distribution shard on the standard hosted runner. Keep
  the runner's existing CPU-based worker count and its full selection across
  both Distribution check roots. Preserve file outcomes, Node case outcomes,
  and per-file timings through CI proof, including when a check fails.
- Before landing the change to the job layout, measure repeated runs of the
  one-shard candidate on the hosted runner. Include queue time, setup, checks,
  and report upload in Distribution wall time. Keep the suite cutoff and job
  timeout as configured.

#### Key examples

- Given the optimized suite, one hosted Distribution job runs the same full
  file selection once with parallel workers. CI proof shows one complete file
  part with timings and one complete Node case part for the tested revision.
- When a check fails, the job reports failure and CI proof retains the
  available outcomes and timings with any gaps visible.
- When repeated one-shard runs beat the recorded three-shard Distribution wall
  time and leave reserve below the cutoff, the one-shard layout can land. If a
  candidate misses either measure, trunk keeps the three-shard layout while
  optimization continues.
