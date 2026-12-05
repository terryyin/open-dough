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

<a id="family-timing"></a>

## Measuring the four family improvements

Use [main run 47464691067, attempt 1](https://github.com/terryyin/open-dough/actions/runs/47464691067#artifacts)
at `0be138bf4` as the starting point. The three test-times artifacts measure elapsed
seconds per scheduled file. Parallel files overlap. CI retained case outcomes
but no individual case durations. The figures below are file sums from that run.
That run is a sizing reference only. With no change to their files, a family's CI
sums vary widely between main runs: the publication family summed between 153.9 and
266.6 s. Judge each story's CI gain against the median of several recent main runs
for its family, taken when the story is judged, not against this single run.

For each story, time the original family and its replacement under the same runner,
workers and load. Use Node's per-case report for unit cases and count shell scenarios
explicitly before converting them. Aim for **100 ms per unit case**, with all ordinary
unit cases under one second. Report the median, p95, maximum, cases over 100 ms and
what each outlier pays for. Include private fixture setup and cleanup, and report
shared setup, file startup and full family elapsed time separately. Repeat on comparable
runs and check retained CI file totals. Count cases and the E2E seconds added or reused
so moving work, merging case names or hiding setup cannot masquerade as a speedup.

For each removed variant, identify the regression and the surviving test that detects
it. Demonstrate a representative rejected input or deliberate fault before retiring
its predecessor. Exercise the highest production operation with an enforced input and
result contract. Where today's boundary is shell or unchecked JavaScript, keep the
external entry and introduce a narrowly scoped, statically checked production contract
(e.g. JSDoc checked by TypeScript for both implementation and test callers). Verify the
check rejects a wrong argument or result shape. Keep cheap real disk and Git operations,
isolate mutable state, and drive time-dependent transitions by events or a controlled clock.
Across the four stories aim for three representative real workflows under
`e2e/distribution/`, one per family, extending an existing journey wherever it owns
the interaction. Scripted hosts exercise harness wiring. Actual host acceptance still
follows [ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md).

<a id="publish-the-exact-candidate-from-a-moved-workspace"></a>

### Publish the exact candidate from a moved workspace

**Identity:** SEED-464#publish-the-exact-candidate-from-a-moved-workspace
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/990-publish-the-exact-candidate-from-a-moved-workspace/PLAN.md"}
```

**Goal:** A Distribution maintainer gets a failing test when execution-increment
publication pushes the workspace's `HEAD` instead of the exact accepted
candidate. Today no maintained check publishes from a workspace whose `HEAD`
differs from the candidate.

**Scope:** add one case to
`Distribution/tests/skills/dough-execute-plan/execution-increment-publication.test.mjs`
([plan](../slice-plans/990-publish-the-exact-candidate-from-a-moved-workspace/PLAN.md)).
Product behavior is unchanged.

<a id="merge-distribution-tests-into-one-ci-job"></a>

### Run Distribution tests in one fast CI job

**Identity:** SEED-464#merge-distribution-tests-into-one-ci-job
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/979-run-distribution-tests-in-one-fast-ci-job/PLAN.md","assessment":"not-ready","reasons":["The one-hosted-runner speed premise is unobserved: main runs 47524350026 and 47527395597 (2026-12-05) still sum 1,937 s and 1,909 s of Distribution file time over 660 files, far above the roughly 800 s one shard needs. The Taken SEED-464 family and redundancy stories must land, and five comparable three-shard runs must pass the plan's pre-Take speed and deadline-reserve screen."],"basis":{"document":"ea729f34ba10c72e8e1a1780d00b826792a4edf68a3dd26cef7ec93390fd6b41","plan":"3187ca8d7f8804b1f9ed03ae93d858a8e58baafb19dc49c160f2dcbe877be4f5"}}
```

#### Goal

Maintainers get the complete Distribution verdict from one standard hosted CI
job. The job runs all retained checks in parallel and returns the verdict
sooner than the current three-shard Distribution path, with reserve for
ordinary runner variation.

#### Scope

- Keep the three shards while the family stories above and
  removing redundant Distribution checks
  cut test time and preserve the behaviors those checks protect. Take this
  story once comparable hosted timings show that the workload can plausibly
  meet the one-job target.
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
