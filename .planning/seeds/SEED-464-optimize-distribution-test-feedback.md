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

<a id="run-distribution-tests-in-one-fast-ci-job"></a>

### Cut managed delivery test time

**Identity:** SEED-464#run-distribution-tests-in-one-fast-ci-job
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/978-cut-managed-delivery-test-time/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"871ceb76a34696d36cc54b0385c93d890a54c5df23fd882e211c9a6afca7dd81","plan":"f7471f1b1aa18989bd6cea4e6b034bb614a42aeb8e727106c54e39848af12a1a"}}
```

#### Goal

Maintainers get faster Distribution feedback from the managed
execution-increment delivery tests, the largest family in the suite, while
every distinct delivery behavior keeps its proof. The saving moves the
suite toward one fast CI job.

#### Scope

- Cover the `execution-increment-managed-delivery*` tests: 20 files
  whose summed time averaged 109 s over main runs 47352509136,
  47334311132 and 47319107104 (91–147 s). Review what each case protects.
- Prove observer and session selection decisions directly at their owning
  production code over small prepared state. These include ownership
  gaps, Codex streams, explicit versus ambient sessions, and resume
  adoption. Follow the
  [shared test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
  and the MakeMe convention where selected.
- Keep representative real journeys through the installed `deliver` and
  resume commands: Trunk Mode and Story Branch delivery with a delayed CI
  failure, a reconciled push, transport stalls and lost-push recovery, and
  one ownership gap end to end. Remove a case only after surviving proof
  catches the same regression.
- Leave other test families and the CI job layout to later stories.

#### Key examples

- A coordinator that owns two live observers of its target gets an
  ambiguous ownership gap. A direct test over two claimed observers
  proves it without a Git repository or a delivery.
- The installed `deliver` command in Trunk Mode still publishes, attaches
  the accepted SHA, and passes a delayed CI failure to its coordinator
  through a real worker.
- Comparable CI timings show the family's mean summed file time at most
  half of its 109 s baseline. The change names each removed case and the
  proof that now covers its behavior.

<a id="merge-distribution-tests-into-one-ci-job"></a>

### Run Distribution tests in one fast CI job

**Identity:** SEED-464#merge-distribution-tests-into-one-ci-job
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/979-run-distribution-tests-in-one-fast-ci-job/PLAN.md","assessment":"not-ready","reasons":["The current hosted workload exceeds the one-shard timing budget. Optimized three-shard runs must pass the pre-Take speed and deadline-reserve screen before exercising the full one-shard candidate."],"basis":{"document":"a102e5729c1b8a4f27ae3145eb2eae04d1cc1b570649f06ee7bfa581c9a9b234","plan":"21437d6cdceaca3a14155e35f877ac8af1f6882c198a8d2cc5e31d018396aecc"}}
```

#### Goal

Maintainers get the complete Distribution verdict from one standard hosted CI
job. The job runs all retained checks in parallel and returns the verdict
sooner than the current three-shard Distribution path, with reserve for
ordinary runner variation.

#### Scope

- Keep the three shards while separate optimization work cuts test time and
  preserves the behaviors those checks protect. Take this story once comparable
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
