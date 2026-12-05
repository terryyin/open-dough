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

<a id="prove-saved-baseline-reuse-once"></a>

### Verify saved baseline reuse with one real candidate launch

**Identity:** SEED-464#prove-saved-baseline-reuse-once
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

As a maintainer, I want to know that a saved baseline can drive a new comparison
and retain its provenance, with rapid feedback for each decision about reuse.

- **Research.** `native-comparison-baseline-reuse.sh` took 66.5 s. It captures two
  baselines, runs four candidate-only comparisons and two fresh pairs. All ten
  sessions use a scripted host, but each enters the real Git-backed case and
  evidence pipeline. Its distinctive assertion counts launches after reuse.
  Existing `native-comparison-baseline-applicability.test.mjs` covers revision,
  material inputs, changed assessor and explicit fresh requests. Its 11 cases
  took 0.8–5.5 ms each locally on Node 24.21.0 (one file worker, December 5).
- **Implement.** Make the acquisition operation behind
  `native-comparison-baseline-acquisition.mjs` callable with checked inputs and
  a result that identifies the required arms. Exercise its real applicability,
  projection and report code on small archives and private files. Reuse the
  current baseline builder. Give this operation ownership of selecting one or
  both arms, deciding from the applied settings and recording provenance.
- **Acceptance.** A valid archived failure and a successful candidate can show
  improvement. Incompatible applied settings prevent a comparison. A missing
  required observation selects both arms. The input archive stays byte-identical
  and a reassessment is retained separately. Cover each rule once at its owner.
  In the family’s one E2E, supply a genuine saved capture, invoke the public
  comparison command and observe exactly one new candidate session and the
  historical baseline in the resulting record. Retire the ten-session matrix
  after equivalent proof. Apply the [family timing criteria](#family-timing).

<a id="verify-installation-at-the-payload-boundary"></a>

### Verify installation and update rules on small real payloads

**Identity:** SEED-464#verify-installation-at-the-payload-boundary
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

As a maintainer, I want fast, specific feedback when an installer change could
overwrite a client edit, misregister hooks or certify an incomplete update.

- **Research.** Thirty installation files summed to 316.2 s. `install-all-tools.sh`
  (27.4 s) installs repeatedly and snapshots both native trees. `update-refuses-unverifiable.sh`
  (26.9 s) already shares an installed template but copies it for each refusal.
  `compare-payload.sh` (26.5 s) sets up releases to exercise path and byte differences.
  In a local feasibility probe, the production `open-dough-payload-bytes.mjs copy-then-match`
  copied and verified one real file in 22–27 ms including Node startup (seven calls).
- **Implement.** Put ordinary/forced update decisions behind the highest checked
  install/update operation used by the CLI. Supply a complete *small fixture release*
  in a private directory. Use real bytes, modes, missing paths and two native roots.
  Exercise tag selection with a minimal real tagged Git repository only where tag
  identity changes the result. Reuse the production byte copier and `mergeDocument`
  hook merge. Give hook variants to the hook owner, payload variants to the updater.
- **Acceptance.** Editing a managed file in the sibling root causes ordinary update
  to refuse before either root changes. A verified equal release preserves mtimes.
  After a failed copy the new version is never certified. Forced replacement preserves
  unrelated files and client configuration. Use one E2E to install the complete
  shipped payload and update from a local tagged source through the public command,
  verifying both layouts and the recorded version. Preserve historical release formats
  with small real fixtures. Apply the [timing criteria](#family-timing) and
  [ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md).

<a id="verify-publication-from-observed-git-state"></a>

### Verify publication decisions from observed Git state

**Identity:** SEED-464#verify-publication-from-observed-git-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

As a maintainer, I want a fast failure that tells me whether publication evidence
was read incorrectly or a verdict accepted an unsafe outcome.

- **Research.** Fifteen files summed to 266.6 s. `git-publication-native.sh`
  (46.9 s) calls 19 suites covering assessors, observers and harness behavior.
  The workspace and owned-context scripts took 33.8 and 32.9 s. Their checks
  repeatedly set up repository state and also vary individual evidence fields.
  A smaller sibling already calls `publicationStreamFields` on real host-format
  streams. Its four tests took 0.2–4.6 ms each locally with one Node file worker.
- **Implement.** Parse observations once at the shell boundary of
  `git_publication_assess`. Invoke the real verdict operation with a checked
  journey-specific observation. Give host encoding differences to the existing
  stream reader and outcome differences to the assessor. For observer behavior
  use a private worktree and local bare remote with the minimum refs needed to
  distinguish accepted and rejected candidates. Measure that real Git operation
  before considering a substitute. Avoid crossing hosts × workspaces × verdicts.
- **Acceptance.** A success transcript with the wrong remote tip fails. A rival
  ref or retained human edit changes only the relevant ownership or preservation
  outcome. A single Distribution E2E uses the publication harness to observe a
  real push to a local remote and produce the verdict. Keep the adapter cases that
  distinguish host evidence and retire duplicate journey variants once a fault in
  either observer or assessor is caught. Apply the [timing criteria](#family-timing).

<a id="verify-native-guidance-from-session-evidence"></a>

### Verify native guidance outcomes from retained session evidence

**Identity:** SEED-464#verify-native-guidance-from-session-evidence
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

As a maintainer, I want quick feedback when the evaluator misjudges incomplete
sessions, loses recoverable evidence or wakes a waiting consumer too early.

- **Research.** The native-guidance-checks folder spans two shards. Its files
  summed to 280.8 s, leaving 214.3 s after the separately owned baseline-reuse
  file. Incomplete comparisons, recovery and baseline capture cost 35.3, 32.5
  and 32.3 s respectively. They construct Git/payload fixtures and launch
  sessions to obtain records for decisions about those records. The supplier
  watch also coordinates subprocesses and polls for marker files.
- **Implement.** Start archive export, recovery and pair assessment from minimal
  real retained evidence in a private directory using the existing archive and
  projection code. Extract checked production operations behind shell entry points
  where the decision still lives in shell. Use a tiny real Git history for recovery
  across a renamed case path. Drive supplier observation with the production
  transition given an explicit event or advanced clock, and use an observable
  notification for any remaining process handshake.
- **Acceptance.** A completed failing session remains replayable after raw cleanup.
  An interrupted session with missing turns cannot produce a complete verdict.
  Recovery finds the earlier case after a rename and rejects a tampered record.
  A nonqualifying publication leaves the consumer waiting and a qualifying one
  wakes it once. Reuse the [baseline story’s public journey](#prove-saved-baseline-reuse-once)
  for session wiring and the existing launch-command E2E for its historical
  observer. Keep arm selection in the baseline story. Apply the [timing criteria](#family-timing).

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
  Continue into `delivery-evidence` while redundancy remains. Installation,
  Git publication and native guidance comparisons have dedicated stories above.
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
- A delivery-evidence check and an execution check repeat the same publication
  assertion. Keep one proof of that outcome and the distinct rules in each family.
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
