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

#### Starting evidence

From the closed Git-heavy story (recoverable from its plan in Git history):

- Fixture reuse pays only when `scripts/test.sh` gives its jobs a shared
  run directory or a cache survives across runs. Each of the nine users of
  `native-comparison-pair-fixture.sh` builds it once (about 5 s), so a
  once-per-run template cannot beat one build per file.
- After that story, the native-comparison family averaged 172.6 s over
  three CI attempts of run 47324861062 (from 214.0 s);
  `native-comparison-baseline-reuse.sh` is its largest file at 46 s.
