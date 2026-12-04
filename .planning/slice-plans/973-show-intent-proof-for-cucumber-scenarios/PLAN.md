# Show Intent proof for Cucumber scenarios

**Identity:** SEED-463#show-intent-proof-for-cucumber-scenarios
**Source:** [Story](../../seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#show-intent-proof-for-cucumber-scenarios)

## Goal and scope

A `.feature` file's Proof tab in Intent lists each scenario with its own CI
outcome and runtime, from a scenario breakdown that the shared CI proof
collector carries below the file figures. Open Dough, Doughnut and Pygardon
publish that breakdown for their Gherkin entries.

Included: an opt-in case breakdown in the shared collector
(`Distribution/src/skills/dough-test-optimization/scripts/ci-proof-*.mjs`)
and its [CI proof summary](../../../Distribution/src/skills/dough-test-optimization/references/ci-proof-summary.md)
guidance; the dashboard's summary schema and the file Proof tab; Open Dough's
`e2e` CI wiring; a release and the Doughnut and Pygardon CI changes.

Excluded (story scope limits): per-case breakdown for non-Gherkin files;
scenario figures in story CI comparisons, selections and timing history,
which stay at the file level.

Assumption: the summary names a case only by its file and line. Intent reads
scenario names and boundaries from the feature source at the shown revision,
so the collector stays unaware of Gherkin.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure, including client CI failures. A delegated focused
proof command starts with `npm run --silent lint -- --authored &&`
(AGENTS.md). Run `npm run --silent format` before each Open Dough commit.
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) for
Distribution and dashboard test data, and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
with [`intentFileProofPage.ts`](../../../dashboard/test-support/intentFileProofPage.ts)
for the Proof tab. Install dependencies with `npm ci` at the pinned Node
(`.node-version`, 24.21.0) before the first local run. No full local suite is
required: the shared collector keeps file-only output unchanged, and hosted
CI runs the rest.

North Star: [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
(the scenario list takes the shown summary and source text as typed inputs;
no new test-support wrapper) and
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
(the Proof tab spec runs under `dashboard/frontend-tests/`).

## Key examples

1. A feature holds two scenarios; one passed in 2.1 s and the other failed
   after 9.4 s. The Proof tab keeps the file's 1 passed, 1 failed, 11.5 s and
   lists each scenario by name with its own outcome and runtime.
2. A Scenario Outline with three example rows, one failed, is listed once with
   2 passed, 1 failed and the rows' summed runtime.
3. A `@wip` scenario the CI run filtered out is listed as not reported by this
   CI result, never as passed.
4. A summary without a scenario breakdown shows the file figures as today and
   says the scenario breakdown is unavailable for this result.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Open Dough's E2E proof record names each generated scenario at its `.feature` file and scenario line. | `dashboard/backend-tests/intent/proof-record-features.spec.ts` (commit `004ac88f8`) asserts the record's `location` is the feature file and playwright-bdd's `pickleLine`; CI run [47268214705](https://github.com/terryyin/open-dough/actions/runs/47268214705) on `5dd3565a6` passed. Its `ci-proof-summary-attempt-1`, downloaded with `gh run download` on 2026-12-04, files the `e2e` case evidence under the three `.feature` paths (for example `e2e/stories/published-work-empty.feature`, 1 passed, 2051 ms). | Holds. Slice 1 reads `location.line` from the same record. |
| Cucumber's message report gives each pickle's line, and an outline's example rows have their own lines. | Doughnut and Pygardon both pin `@cucumber/cucumber` 13.3.0. In job scratch, `cucumber.js --dry-run --format message:out.ndjson` on a feature with one scenario (line 3) and an outline (line 6, rows at 11 and 12), using Pygardon's installed binary. | Pickles carry `location.line` 3, 11 and 12 with `uri`, and `astNodeIds[0]` is the scenario's id. Slices 6 and 7 name `path:<pickle line>`; Intent assigns lines 11 and 12 to the outline at line 6. A dry run reports no outcomes; the converters already read outcomes from the same envelopes. |
| Both clients convert their Cucumber report into `<status>\t<path>` outcome lines for `fragment --outcomes --unit case --by-file`. | Read `origin/HEAD` on 2026-12-04: Doughnut `scripts/ci/ci-proof-outcomes.mjs` (`cucumber` format, `pickle.uri`) through `.github/ci_proof_fragments/action.yml`; Pygardon `infrastructure/ci/test-case-outcomes.py` for `e2e_test/features` through `infrastructure/ci/emit-ci-proof-summary.sh`. | Each client changes one converter and its Cucumber fragment call (Pygardon's `collect_report` shares `write_case_fragment` with Vitest, so the flag is passed for the Cucumber call only). Pygardon's `e2e_test/packaged/features` publishes no proof today and stays out. |
| The Proof tab of a file shown with a single CI result renders the file figures through `FileProofTable`. | Read `dashboard/src/IntentFileProofView.tsx` at `926398b69`: the `summary` evidence path calls `unitCellsAt(entry, path)` and renders `FileProofTable`. `IntentFileReading.tsx` holds the file `text` beside it. | Slice 2 adds the scenario list on this path only; the comparison and selection paths stay unchanged. |

## Ordered slices

### 1. Carry each case's figures under its file in the CI proof summary
Type: Behavior
Status: done

Behavior: a Playwright record holds two tests of one feature at lines 3 and 7
(passed 2100 ms; failed 9400 ms), and an outcomes file holds
`passed\te2e/a.feature:3` and `failed\te2e/a.feature:7` with matching times.
`fragment --by-case` (which implies `--by-file`) and then `summarize` give
the file entry `cases`: `[{line: 3, passed: 1, …, durationMs: 2100}, {line:
7, failed: 1, …, durationMs: 9400}]`, summed across parts like the file
figures. The file figures stay as today. Without `--by-case` the output is
byte-identical to today's. Summary validation rejects cases that do not sum
to their file's figures. A case without a line, such as an outcome line
naming only a path, counts toward its file and makes that file's `cases`
absent, so a partial breakdown is never shown as complete.

Update `ci-proof-summary.md`: the `--by-case` option, the `<path>:<line>`
outcome label, the record's `location.line`, and that older summaries
without `cases` stay valid.

Proof: new cases in
`Distribution/tests/skills/dough-test-optimization/ci-proof-breakdown.test.mjs`
and `ci-proof-breakdown-summary.test.mjs`, data through
`Distribution/tests/support/makeMe.mjs`; run them with the existing
breakdown, units and summary tests:
`npm run --silent lint -- --authored && scripts/test.sh Distribution/tests/skills/dough-test-optimization/`.

Learnings: `scripts/test.sh` takes files and runs under `bash`, so the
working proof is `npm run --silent lint -- --authored && bash scripts/test.sh
Distribution/tests/skills/dough-test-optimization/*.test.mjs` (101 tests),
plus the collector consumers in `Distribution/tests/support/ci-proof-*.test.mjs`
and `frontend-test-proof.test.mjs`. The cases live in the new
`ci-proof-case-breakdown.test.mjs`. The collector gained
`ci-proof-cases.mjs` and `ci-proof-outcome-lines.mjs`, so its copy list in
`ci-proof-summary.md` is nine modules: slices 6 and 7 copy both new modules.
`--by-case` refuses outcomes of `--unit file`.

### 2. List each reported scenario in a feature's Proof tab
Type: Behavior
Status: done

Behavior: with a shown summary whose `e2e/a.feature` file carries `cases` at
lines 3 and 7 (example 1), and a source with `Scenario:` at 3 and 7, the
Proof tab keeps the file row and lists "Scenario: <name>" with passed 2.1 s
and failed 9.4 s. With an outline at line 6 and cases at its example rows 11,
12 and 13 (example 2), it lists the outline once with 2 passed, 1 failed and
the summed runtime.

One rule: each case line belongs to the scenario whose block (from its
`Scenario` / `Scenario Outline` / `Example` keyword to the next scenario,
`Rule` or end of file) contains it. Extend `dashboard/src/ciProof.ts`'s file
schema with optional `cases`. The list is a component taking the file's
cases and source text as typed inputs, rendered from
`IntentFileProofView`'s `summary` path for a Gherkin source.

Proof: a new spec in `dashboard/frontend-tests/intent/` driving the Proof tab
through `intentFileProofPage.ts`, with the summary built by a MakeMe step:
`npm run --silent lint -- --authored && npm run test:dashboard:frontend -- dashboard/frontend-tests/intent/<spec>`.
Rendered output is added: also run the specs that read the file Proof tab
whole (`git grep -l intentFileProofPage dashboard/frontend-tests`).

Learnings: `intentFileProofPage.ts` is a Playwright page object, unusable
under Vitest browser mode, so `intent-file-scenario-proof.spec.ts` mounts
`IntentFileProofView` with the summary (MakeMe `aCiProofEvidence.withCasesIn`)
and source text as typed inputs; `.spec.ts` keeps MakeMe selected. Scenarios
render as a second table, "CI proof of scenarios in <path>", from
`gherkinScenarioCases.ts` and `IntentScenarioProof.tsx`. `IntentFileReading`
passing `text` is covered only by typecheck until slice 4's live observation.
A scenario with no cases would read "no CI result" through `ciScopeCellsOf`:
slice 3 gives it its own wording.

### 3. Name unreported scenarios and an unavailable breakdown
Type: Behavior
Status: done

Behavior: a scenario whose block holds no case line in a file that has
`cases` is listed as "Not reported by this CI result" (example 3). A
Gherkin file whose shown summary has no `cases` (an older summary or a
file-only fragment) keeps today's file row and says "Scenario breakdown is
unavailable for this CI result." (example 4). A case line outside every
scenario block is counted in no scenario and named once as unplaced, so the
listed scenarios never claim more than the file figures.

Proof: cases in slice 2's spec, run with the same command.

Learnings: wording is "Not reported by this CI result" (via
`ciUnavailableCellsOf`), "Scenario breakdown is unavailable for this CI
result." and "This CI result reports a case at line 4 of <path>, outside
every scenario." (lines joined by `joinedAnd`). The breakdown comes from the
first unit carrying `cases`; the unavailable line shows before the source
loads. No existing spec opens a Gherkin file's Proof tab, so no other
consumer changed. The slice clock read 26.8 minutes because it ran through a
developer question; the implementation itself took under 3 active minutes,
so the sizing held and nothing was reverted.

### 4. Publish the scenario breakdown from Open Dough's E2E CI
Type: Behavior
Status: planned

Behavior: after a CI run of this revision, its `ci-proof-summary-attempt-1`
lists `cases` for each of the three `e2e/**/*.feature` files, and the local
dashboard's Proof tab for `e2e/stories/published-work-empty.feature` on that
run lists its scenario as passed with its runtime.

Add a `by-case` input to `.github/actions/ci-proof-fragments/action.yml` and
set it only where the `e2e` group writes its fragments
(`.github/workflows/browser-test-group.yml` for that group).

Proof: `gh run download <run> -n ci-proof-summary-attempt-1` with the
`cases` check, then the Proof tab observed in the worktree's headless
Chromium against the local dashboard. Run IDs go in the proof record.

### 5. Release the shared support and refresh client installations
Type: Behavior
Status: planned

Behavior: a new Open Dough release carries the `--by-case` collector and its
guidance; Doughnut and Pygardon have it installed.

Use [release-and-update-clients](../../../.agents/skills/release-and-update-clients/SKILL.md).
Before it starts, ask the developer for one go-ahead that covers the
release and the client pushes of slices 5 to 7 (Current decisions).

Proof: the release tag, and each client's installed
`dough-test-optimization/scripts/ci-proof-fragments.mjs` accepting
`--by-case` on a two-line outcomes sample.

### 6. Publish Doughnut's scenario breakdown
Type: Behavior
Status: planned

Behavior: a Doughnut CI run's summary carries `cases` for its
`e2e_test/features` files, and Intent's Proof tab for a Doughnut feature with
a Scenario Outline lists the outline once with its rows' figures.

Copy the refreshed collector modules into `scripts/ci/`. In
`scripts/ci/ci-proof-outcomes.mjs`, the `cucumber` format names each case
`<uri>:<pickle line>`. Pass `--by-case` for the Cucumber fragment only.
Follow Doughnut's own test and commit rules.

Proof: Doughnut's converter tests (or a new case beside them) for the label;
then the CI run's downloaded summary and the Proof tab, with the run cited.

### 7. Publish Pygardon's scenario breakdown
Type: Behavior
Status: planned

Behavior: a Pygardon CI adapter attempt's summary carries `cases` for its
`e2e_test/features` files, and a feature with a `@wip` scenario lists that
scenario as not reported.

Copy the refreshed collector modules into `infrastructure/ci/`. In
`infrastructure/ci/test-case-outcomes.py`, Cucumber cases are named
`<uri>:<pickle line>`; `emit-ci-proof-summary.sh` passes `--by-case` for the
Cucumber reports. Follow Pygardon's own test and commit rules.

Proof: Pygardon's converter tests for the label; then the adapter attempt's
summary and the Proof tab, with the attempt cited.

## Proof map

| Promise | Slice |
| --- | --- |
| Example 1: each scenario's own outcome and runtime | 1, 2, 4 |
| Example 2: an outline is one scenario with its rows' figures | 2, 6 |
| Example 3: a filtered scenario is not reported, never passed | 3, 7 |
| Example 4: no breakdown keeps the file figures and says so | 1, 3 |
| Older summaries and collector copies keep working | 1, 3 |
| Enabled in Open Dough, Doughnut and Pygardon | 4, 6, 7 |

## Current decisions

- Execution was started in Story Branch Mode on
  `claude/show-intent-proof-for-cucumber-scenarios`, published base
  `90e3a94de`. Slice 5 releases from trunk, so slices 1 to 4 land on trunk
  before it.
- Slice 5 publishes a release and pushes to two client repositories. The
  story's scope authorizes enabling the clients; execution still asks the
  developer for one go-ahead before slice 5 and continues independent work
  meanwhile.
- Cases are identified by line only. Names come from the source at the shown
  revision, which the summary's revision already pins.

## Concern evidence

Refinement was not needed: each slice has one outcome and proof loop, and the
scenario rule is one containment rule shared by slices 2 and 3. Slices 6 and
7 depend on CI runs in other repositories; their timing is outside this
plan's control but not a readiness concern.
