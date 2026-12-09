---
id: SEED-464
status: active
planted: 2026-12-04
planted_during: Terry requested faster, browser-free Distribution tests with selective E2E coverage
trigger_when: selected from the product backlog
scope: stories covering Git-heavy checks, browser removal, and family test-time cuts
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

<a id="keep-the-node-group-inside-its-run-deadline"></a>

### Keep the Node group inside its run deadline

**Identity:** SEED-464#keep-the-node-group-inside-its-run-deadline
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/997-keep-the-node-group-inside-its-run-deadline/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"bad68cdc6e6a46c35df1e19dfffa1513ebc1b5cf5022721e2ef8ad6b2c4b796b","plan":"b4eeb402b45502eb576b6cb337f90ad4f5d86116c87d31e7795760384bb63427"}}
```

**Goal:** A maintainer's main CI run stays green when GitHub gives the
Distribution Node group a slow runner. Today the group fails on its 320 s
run deadline there with every finished file passing.

**Scope:** extend only the Distribution Node group's absolute run deadline
from 320 to 400 seconds from the established setup epoch, with an eight-minute
outer job timeout so the runner can finish cleanup and retain diagnostic
reports. The maintainer selected the deadline option on 2026-12-09. Keep
the Shell group's 320-second cutoff and six-minute outer timeout, the
180-second setup and per-file safety limits, and the same test selection,
job count, proof artifacts and failure semantics. Do not split the workload,
change test coverage, or introduce in-process CLI entry points.

Evidence from the Current decisions of
`9ab5ab6e1b811f9e60505d79ed5f7ce93a0b81d3:.planning/slice-plans/995-speed-up-slowest-distribution-tests/PLAN.md`:

- Run 48220090011 on `bd3d01a39` stopped at the deadline with 540 of 590
  files finished; every file took 1.44–2.00 times its time in run
  48200231077 (median 1.75).
- 6 of 19 main runs before 2026-12-09 reached 302–313 s and 5 of them
  failed.
- Four job slots stay full; an ordinary 785 s aggregate file time at 1.75
  times slowdown requires roughly 344 s of test work at full occupancy,
  before setup and scheduling overhead. A 400 s cutoff provides margin
  without another CI job. This addresses the observed slowdown, not an
  unbounded runner or setup failure.

**Key examples:**

- On a runner where the Node workload takes 1.75 times its ordinary time
  and setup plus overhead fit the remaining allowance, the group can finish
  and publish all its results instead of stopping at 320 seconds.
- A Node file that hangs is still stopped and named by the per-file or
  group deadline; the group fails and retains diagnostic proof, rather than
  being cancelled before reports are kept.
- The Shell group still stops at its original cutoff; ordinary Node
  completion and genuine test failures still report immediately.
