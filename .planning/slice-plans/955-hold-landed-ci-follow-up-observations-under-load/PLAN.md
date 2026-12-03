# Hold landed CI follow-up observations under load

**Identity:** SEED-319#hold-landed-ci-follow-up-observations-under-load

**Source:** [Hold landed CI follow-up observations under load](../../seeds/SEED-319-landed-ci-follow-up-observations-under-load.md#hold-landed-ci-follow-up-observations-under-load)

## Goal and scope

Keep the three surviving Done wall-time history cases within their existing
observation and case budgets under parallel local load and in hosted CI.
Cover the collected publication through restart and refresh, and both ways a
different build can supply the represented landing's timing. Repair a miss
only after observing it on the current test path.

| Original inventory | Disposition |
| --- | --- |
| `landed-ci-repeat-reconciliation`, `landed-ci-follow-up-reading`, `landed-ci-history-comparison-run`, `landed-ci-scope-build-provenance`, `landed-ci-scope-later-build` | Stay with the typed backend Vitest proof. Relevant migrations or preservation include `37ff718eb`, `28585ec8e`, `c17728e84`, and `6e9714725`. |
| `landed-ci-repeat-receipt-boundary` | SEED-330 retired the setting-dependent case in `598738702` when qualifying receipts began to follow up automatically. |
| `intent-ci-done-reference-lifecycle`, `intent-scope-prior-build-average` | The reference lifecycle moved to component proof in `bdca8b1f4`. SEED-331 replaced the scoped prior average with the scope glance in `92574ccd3`, and `1018e557d` moved that glance to Vitest. |
| SEED-287 repeat admission and no-proof recovery, SEED-314 automatic repeat and verdict | Keep the previously agreed ownership. SEED-287 closed in `c744f46d1`; its persisted-evidence readiness principle applies here. |
| `intent-ci-done-prior-build`, `intent-ci-done-prior-provenance` | Run the two surviving E2E specs. `3157545ad` reshaped the Done reads and repaired older reference flakes, so reproduce on the current journey before proposing another repair. |

## Existing signals and boundaries

- The [collected publication](../../../e2e/intent/intent-ci-done-prior-build.spec.ts)
  supplies landing records and Actions answers. It already observes the
  collector's persisted `run/103/1` summary through `retainedProofs` before
  restarting the reader. Reuse that boundary for collector completion and
  `doneHistoryRead` for a refresh response. A visible readout still has its own
  assertions after the response.
- The [equivalent and later builds](../../../e2e/intent/intent-ci-done-prior-provenance.spec.ts)
  arrange retained build facts and read the published review via
  `waitForHistoricalReview`. They observe requests to the authenticated history
  reader and the resulting Done history through `doneWallTimeHistory`. The
  represented landing, completion, and measured build are distinct inputs.
  A settled comparison panel alone cannot establish that the history read has
  settled. Reuse the relevant response or page observation at the first
  reproduced miss.
- The shared rule is to observe the operation that produced the state under
  assertion. Apply SEED-287's persisted-evidence rule at that operation.
  `ciFollowUpKeptPriors` builds frozen repeat references for the repeat ledger.
  These Done histories already have their own retained build inputs and read
  owners. Keep synchronization with those owners.

## Decisive premises

| Consuming operation | Preparation observation | Remaining evidence |
| --- | --- | --- |
| The E2E runner reaches collected restart/refresh, equivalent-parent provenance and later-build provenance at two workers. | On the AC-powered 16-logical-core Mac, Node 24.21.0 and locked Chromium 158.0.8127.18, the owned checkout at `279f3f88ca` passed the command below four times on 2026-12-03. Its `--list` form selected exactly these three cases. The first round started at one-minute load 19.53 and ended at 20.62, with case durations 12.0 s, 9.7 s and 9.7 s respectively. The other rounds each passed 3/3 with samples between 13.39 and 19.10. | Slice 1 owns the baseline at one-minute load 30–40 on the target Mac. Available samples give no complete qualifying run and no reproduced miss. Use a window from ordinary work or the approved controlled CPU workload. |
| A synchronization repair addresses the first operation that actually misses its observation. | Current setup reaches the persisted summary, reviewed landing and authenticated history paths above. All observed runs finished within their budgets. | Slice 1 captures the failing step and separates collection, response, render and case-budget misses before either repair slice runs. |

## Outside-in proof

| Promise | Owning slice and observation |
| --- | --- |
| The selected execution landing survives restart and later same-story publication. Refresh keeps the prior average and chart, with zero additional Actions calls. | Slice 1. The prior-build case checks the persisted summary, selected timing, prior count and average, change cue, chart, scroll, refresh and provider request count. |
| Equivalent and later measurements read history at the represented landing and give its selected build the correct timing and explanation. | Slice 1. Both provenance cases check the historical review, requested revision, selected mark, timing, average and change. |
| Both specs retain every observation at the agreed budgets and give the same local and hosted verdict. | Slice 1 qualifies all three cases with three consecutive runs and matching published `ci.yml` E2E proof. |

## Slices

### 1. Identify any Done history observation that still misses under load

Type: Behavior
Status: done
Estimate: 5–10 active minutes

Behavior: On the awake AC-powered target Mac, run the three cases at two
workers and sample one-minute load before, during and after each run. Count
runs whose samples stay in 30–40. Use ordinary parallel work when it supplies
the load. Otherwise use bounded background CPU workers, record their count and
priority, and stop only those workers when the proof ends. Record the revision,
load samples, verdicts, elapsed times and first failing operation. Retain the
relevant runner output and available trace for a qualifying failure. Three
consecutive qualifying passes settle an unchanged case. If all three qualify,
record the proof and close the repair slices as unnecessary through plan
refinement. An unavailable load window leaves this probe open. A reproduced
failure routes to the affected slice with its causal boundary, or triggers
reassessment if the cause crosses the planned boundaries or effort.

Proof: The focused command below exercises all three cases. Retain the
profile samples alongside the result and use the matching hosted proof for
unchanged journeys.

## Execution complete

Product advice: No backlog change. Keep the representative E2E journeys for
collection through restart and refresh and for both build provenance choices.
The three qualifying local runs and matching hosted proof support retaining
their existing synchronization and observation budgets.

The retrospective reviewed the Take and the planning-only proof commit
`ab1549154fede2cad92aa67277be22aeed8ddc1c` against the accepted scope and ADR 0002.
The test suite drove the investigation. There were no code edits, coverage
removals or evidenced defects that needed a correction. The aborted load
calibration led to the bounded feedback adjustment recorded below.

## Local verification and delivery

Run long local checks from an awake Mac on AC under `caffeinate -s -i`
([AGENTS.md](../../../AGENTS.md#failing-and-flaky-tests)). Keep the existing
default case timeout and 5 s observations. The prep observation used the
runner portion of the command, with an additional `--list` for selection.

```sh
caffeinate -s -i /bin/sh -c '
  npm run --silent lint -- --authored &&
  env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
    npm run --silent test:e2e -- --workers=2 --retries=0 --reporter=list \
    "intent-ci-done-prior-(build|provenance)[.]spec[.]ts"
'
```

For a repair, trace the actual changed boundary and its consumers with the
installed [consumer trace](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
For a changed shared read or observation, include its emitted cue, response or
persisted attempt as a search term and run every reached reader. Use the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every failure, then apply the usual post-change refactor, delivery and
hosted CI gates. Preserve runner budgets and assertions throughout.

## Current decisions

- Keep the existing E2E boundary, MakeMe inputs and page objects. Apply
  `dough-makeme` and `dough-page-objects` selection before a test edit. Follow
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the existing product readiness signals at their owners.
- Follow [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  by reusing each signal at its owning operation.
- The three qualifying runs met the collection/restart and provenance
  promises, so the two conditional repair slices were removed. The focused
  baseline and the hosted proof cover every case at the existing budgets.

## Execution context

- Story Branch Mode uses `codex/hold-landed-ci-follow-up-observations-under-load`
  in the linked worktree of the same name under `.worktrees/`. The publisher is
  `dashboard-territory.local-open-dough` and the assigned agent is Tsukasa-chan.
- Starting revision `39f8f7b72af3fa3d6b1d11122bacaae573222ab8`. The Take and
  current branch candidate `62df35e750dd9173eb2e8ee290193eab90e4b11e` were
  confirmed on the remote story branch and `origin/main` at startup.
- The checkout passed the locked npm install, native Chromium check, authored
  lint, and Playwright listing of the three planned cases. The story-branch
  `ci.yml` observer `seed-319-44382dec` was stopped with zero unread events.

## Execution evidence

- All three cases passed in hosted E2E shard 3 on
  `bc74db7ea56cca3fcb47e838455ee9f8345f94b7`. The shard's
  `e2e-case-3.json` proof fragment records the collected restart and refresh
  case at 1/1 (5.236 s) and the equivalent and later build cases at 2/2
  (9.548 s combined). The collected case observes the persisted attempt,
  restarted history, refresh read and Actions count. The provenance cases
  observe the published review, requested revision and selected timing.
  The tested revision and current candidate differ only in `.planning/`.
  [Hosted CI run and proof artifacts](https://github.com/terryyin/open-dough/actions/runs/47003412039)
- On December 3, 2026, 16 one-minute load samples from 08:42:19 to 08:44:49
  SGT ranged from 3.27 to 5.36 on the AC-powered 16-logical-core Mac at the
  current candidate. Slice 1 deferred the focused E2E command. The sample log
  and run record are in checkout Git evidence under
  `slice-1-natural-load-20261203T084219`.
- On December 3, 2026, Terry approved testing around one-minute load 35 and
  using controlled CPU contention on this Mac when ordinary work falls short.
  Execution uses 30–40 as the qualifying band and retains the two-worker
  runner, three consecutive qualifying passes and current time budgets. The
  one-minute load was 5.18–5.58 at the resumed proof preflight, so Slice 1
  uses the local controlled workload.
- The initial CPU calibration used 32 workers at nice +5 and overshot after
  Playwright started. It stopped with no case verdict and reaped those workers.
  For the second trial, the supervisor adjusted the number of CPU workers
  from the observed load. The trial sampled about every five seconds, including
  before and after each run, with 9–20 nice +5 workers active during sampling
  and up to 25 in calibration. All 36 owned processes were reaped at exit.
- On `62df35e750dd9173eb2e8ee290193eab90e4b11e`, the focused command in
  Local verification and delivery passed three consecutive times with two
  workers and zero retries. All nine case observations passed. The maximum
  case times were 15.0 s for restart and refresh, 10.2 s for equivalent build
  provenance, and 10.4 s for later build provenance. The run records and
  load samples are in checkout Git evidence under `controlled-load-2.xdmgBl`.

  | Run | Sampled one-minute load | Samples | Command elapsed | Verdict |
  | --- | --- | --- | --- | --- |
  | 1 | 35.14–37.79 | 11 | 46.8 s | 3/3 passed |
  | 2 | 31.87–33.93 | 8 | 30.9 s | 3/3 passed |
  | 3 | 31.61–32.41 | 8 | 33.4 s | 3/3 passed |

## Story obligations

### G1. Qualifying local load proof remains open

Reported: slice 1 — "All three qualifying local observations and three consecutive qualifying passes remain open."
Story clause: "Three consecutive runs in the local profile above establish that the cases hold their observations."
Disposition: proved by slice 1: three qualifying runs in Execution evidence, with all three cases passing per run.
