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
| The E2E runner reaches collected restart/refresh, equivalent-parent provenance and later-build provenance at two workers. | On the AC-powered 16-logical-core Mac, Node 24.21.0 and locked Chromium 158.0.8127.18, the owned checkout at `279f3f88ca` passed the command below four times on 2026-12-03. Its `--list` form selected exactly these three cases. The first round started at one-minute load 19.53 and ended at 20.62, with case durations 12.0 s, 9.7 s and 9.7 s respectively. The other rounds each passed 3/3 with samples between 13.39 and 19.10. | Slice 1 owns the baseline wholly within the agreed natural load profile. Available samples give no complete qualifying run and no reproduced miss. Wait for a window supplied by ordinary parallel work on the target host. |
| A synchronization repair addresses the first operation that actually misses its observation. | Current setup reaches the persisted summary, reviewed landing and authenticated history paths above. All observed runs finished within their budgets. | Slice 1 captures the failing step and separates collection, response, render and case-budget misses before either repair slice runs. |

## Outside-in proof

| Promise | Owning slice and observation |
| --- | --- |
| The selected execution landing survives restart and later same-story publication. Refresh keeps the prior average and chart, with zero additional Actions calls. | Slice 1 baseline and Slice 2 if needed. The existing prior-build case checks the persisted summary, selected timing, prior count and average, change cue, chart, scroll, refresh and provider request count. |
| Equivalent and later measurements read history at the represented landing and give its selected build the correct timing and explanation. | Slice 1 baseline and Slice 3 if needed. Both provenance cases check the historical review, requested revision, selected mark, timing, average and change. |
| Both specs retain every observation at the agreed budgets and give the same local and hosted verdict. | Slice 1 qualifies unchanged cases. The last repair slice, when needed, repeats the full three-case command three consecutive times at equivalent load and accounts for affected consumers. Verify the cases in the applicable hosted `ci.yml` E2E proof on the delivered revision, or matching published proof for unchanged paths. |

## Slices

### 1. Identify any Done history observation that still misses under load

Type: Behavior
Status: planned
Estimate: 5–10 active minutes

Behavior: On an awake AC-powered Mac during ordinary parallel workload, run the
three cases at two workers and sample one-minute load before, during and after
each run. Count runs whose samples stay in 20–30. Record the revision, load
samples, verdicts, elapsed times and first failing operation. Retain the
relevant runner output and available trace for a qualifying failure. Three
consecutive qualifying passes settle an unchanged case. If all three qualify,
record the proof and close the repair slices as unnecessary through plan
refinement. An unavailable load window leaves this probe open. A reproduced
failure routes to the affected slice with its causal boundary, or triggers
reassessment if the cause crosses the planned boundaries or effort.

Proof: The focused command below exercises all three cases. Retain the
profile samples alongside the result and use the matching hosted proof for
unchanged journeys.

### 2. The collected landing remains readable through restart and refresh

Type: Behavior
Status: planned
Estimate: 8–15 active minutes

Behavior: If Slice 1 reproduces a miss in the collected publication journey,
trace the landing receipt through the collector's persisted attempt and the
restarted reader's history request. Correct the observed synchronization or
setup defect using the matching signal. Keep the real collector and reader
restart, the full history assertions and provider-call count.

Proof: Replay the complete prior-build case, including the later publication
and refresh. Use the focused command, repeated load proof and consumer checks
below. If the case qualifies unchanged, reuse Slice 1's matching evidence.

### 3. Equivalent and later builds retain the represented landing's provenance

Type: Behavior
Status: planned
Estimate: 8–15 active minutes

Behavior: If either provenance case misses an observation, trace the
published review response, the request for the represented landing and the
history readout. Correct the observed synchronization or setup defect within
the existing read or page owner. Keep distinct landing, completion and
measurement revisions, and the existing assertions for both selections.

Proof: Replay both provenance cases from opening Done Intent through reading
the selected timing and comparison identity. Use the focused command,
repeated load proof and consumer checks below. If both cases qualify
unchanged, reuse Slice 1's matching evidence.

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
- Slice-plan refinement was unnecessary. The baseline resolves uncertain
  symptoms first. The collection/restart and provenance reads have independent
  proof loops. There are no remaining slice concerns outside the bounded
  load probe.
