# Publish Cucumber scenario proof from Doughnut and Pygardon

**Identity:** SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon
**Source:** [Story](../../seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#publish-cucumber-scenario-proof-from-doughnut-and-pygardon)
**Status:** awaiting story refinement — not ready for slice-plan refinement or execution

Split on 2026-12-04 from
plan 973 (recover with
`git show 50acd908c:.planning/slice-plans/973-show-intent-proof-for-cucumber-scenarios/PLAN.md`)
(SEED-463#show-intent-proof-for-cucumber-scenarios) at its slice 4. Slices 3,
4 and 5 here were that plan's slices 5, 6 and 7, kept as provisional input.
Slices 1 and 2 are that story's corrections from its retrospective and its
wrap-up Intent Coverage check, placed before the release so it ships them. They need that story's
`--by-case` collector on `main` before slice 1 starts. Resume through story
refinement and plan realignment.

## Goal and scope

Doughnut and Pygardon publish the scenario breakdown for their Gherkin
entries, so Intent's Proof tab lists each of their scenarios with its own CI
outcome and runtime. Included: a release with the shared support, both
clients' installation refresh, Cucumber converters and fragment calls, and,
first, the correction that Open Dough's own E2E proof breaks down only its
Gherkin files by case.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure, including client CI failures.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Cucumber's message report gives each pickle's line, and an outline's example rows have their own lines. | Doughnut and Pygardon both pin `@cucumber/cucumber` 13.3.0. In job scratch, `cucumber.js --dry-run --format message:out.ndjson` on a feature with one scenario (line 3) and an outline (line 6, rows at 11 and 12), using Pygardon's installed binary. | Pickles carry `location.line` 3, 11 and 12 with `uri`, and `astNodeIds[0]` is the scenario's id. Slices 4 and 5 name `path:<pickle line>`; Intent assigns lines 11 and 12 to the outline at line 6. A dry run reports no outcomes; the converters already read outcomes from the same envelopes. |
| Both clients convert their Cucumber report into `<status>\t<path>` outcome lines for `fragment --outcomes --unit case --by-file`. | Read `origin/HEAD` on 2026-12-04: Doughnut `scripts/ci/ci-proof-outcomes.mjs` (`cucumber` format, `pickle.uri`) through `.github/ci_proof_fragments/action.yml`; Pygardon `infrastructure/ci/test-case-outcomes.py` for `e2e_test/features` through `infrastructure/ci/emit-ci-proof-summary.sh`. | Each client changes one converter and its Cucumber fragment call (Pygardon's `collect_report` shares `write_case_fragment` with Vitest, so the flag is passed for the Cucumber call only). Pygardon's `e2e_test/packaged/features` publishes no proof today and stays out. |

## Ordered slices

### 1. Correction: break down only Gherkin files by case in Open Dough's E2E proof
Type: Behavior
Status: planned

Source: retrospective of plan 973 (commits `5cee425f2`..`8623472f1`). Its
scope limit says no per-case breakdown for non-Gherkin test files, but the
`e2e` group passes `--by-case` for its whole browser record, so every
`e2e/**/*.spec.ts` file also carries `cases`. CI run
[47290587610](https://github.com/terryyin/open-dough/actions/runs/47290587610)
on `8623472f1` published 738 cases on 438 files, 735 of them on 435
`.spec.ts` files that Intent never lists; the summary grew from 357,459 bytes
(run 47268214705) to 407,536 bytes, against the 1 MiB
`SUMMARY_READ_LIMIT_BYTES` beyond which Intent cannot read the summary.
`Distribution/tests/support/ci-proof-actions.test.mjs` asserts the current
behavior (`["e2e/workflow.spec.ts at 1"]`).

Behavior: a CI run's `ci-proof-summary-attempt-1` lists `cases` for the three
`e2e/**/*.feature` files only; every other file keeps its file figures
without `cases`. Preserve: the collector stays unaware of Gherkin (plan 973's
assumption), so the files to break down are a caller-given selection; file
figures, older summaries and file-only fragments stay unchanged; Intent's
scenario list and its "unavailable" wording are untouched; slices 4 and 5's
Cucumber-only `--by-case` calls keep working.

Proof: a `ci-proof-case-breakdown.test.mjs` case where one record holding a
`.feature` test and a `.spec.ts` test gives `cases` to the feature only; the
`ci-proof-actions.test.mjs` replay assertion naming only an `e2e` `.feature`
file; `ci-proof-summary.md` updated for the selection; then a hosted CI run's
downloaded summary with `cases` on exactly the three `.feature` files and its
byte size, cited.

### 2. Correction: prove the scenario table through the Intent page's Proof tab
Type: Behavior
Status: planned

Source: SEED-463#show-intent-proof-for-cucumber-scenarios wrap-up Intent
Coverage check on `50acd908c` (verdict: confirmed missing test path). With
`text={text}` changed to `text={undefined}` in
`dashboard/src/IntentFileReading.tsx`'s `<IntentFileProof>`, a real
`.feature` Proof tab shows no scenario table, while lint, typecheck,
`intent-file-scenario-proof.spec.ts` and `intent-ci-proof.spec.ts` all still
pass. The existing spec mounts `IntentFileProofView` directly.

Behavior: opening `e2e/a.feature` from the Intent page with a judged-run CI
summary whose `e2e` entry carries `cases` at lines 3 and 7, its Proof tab
lists "CI proof of scenarios in e2e/a.feature" with both scenarios, through
the real `IntentFileReading`.

Proof: a maintained frontend spec built from `mountJudgedRunProof`,
`openSummary`, `openScopeChild` and `openFileProof`, with the summary from
`aCiProofEvidence.withCasesIn` and a configured `gherkin` location whose
`readFile` returns the two-scenario feature. The check's scratch witness
(passed on `50acd908c`, failed under the fault) is the starting shape; its
source is in the check report, not kept in the repository. The witness
replaces, or is kept beside, the direct-mount case for example 1 by the
test-boundary rule.

### 3. Release the shared support and refresh client installations
Type: Behavior
Status: planned

Behavior: a new Open Dough release carries the `--by-case` collector and its
guidance; Doughnut and Pygardon have it installed.

Use [release-and-update-clients](../../../.agents/skills/release-and-update-clients/SKILL.md).
The developer's go-ahead for the release and the client pushes of slices 3
to 5 was given on 2026-12-04 (Current decisions).

Proof: the release tag, and each client's installed
`dough-test-optimization/scripts/ci-proof-fragments.mjs` accepting
`--by-case` on a two-line outcomes sample.

### 4. Publish Doughnut's scenario breakdown
Type: Behavior
Status: planned

Behavior: a Doughnut CI run's summary carries `cases` for its
`e2e_test/features` files, and Intent's Proof tab for a Doughnut feature with
a Scenario Outline lists the outline once with its rows' figures.

Copy the refreshed collector modules (including `ci-proof-cases.mjs` and
`ci-proof-outcome-lines.mjs`) into `scripts/ci/`. In
`scripts/ci/ci-proof-outcomes.mjs`, the `cucumber` format names each case
`<uri>:<pickle line>`. Pass `--by-case` for the Cucumber fragment only.
Follow Doughnut's own test and commit rules.

Proof: Doughnut's converter tests (or a new case beside them) for the label;
then the CI run's downloaded summary and the Proof tab, with the run cited.

### 5. Publish Pygardon's scenario breakdown
Type: Behavior
Status: planned

Behavior: a Pygardon CI adapter attempt's summary carries `cases` for its
`e2e_test/features` files, and a feature with a `@wip` scenario lists that
scenario as not reported.

Copy the refreshed collector modules (including `ci-proof-cases.mjs` and
`ci-proof-outcome-lines.mjs`) into `infrastructure/ci/`. In
`infrastructure/ci/test-case-outcomes.py`, Cucumber cases are named
`<uri>:<pickle line>`; `emit-ci-proof-summary.sh` passes `--by-case` for the
Cucumber reports. Follow Pygardon's own test and commit rules.

Proof: Pygardon's converter tests for the label; then the adapter attempt's
summary and the Proof tab, with the attempt cited.

## Proof map

| Promise | Slice |
| --- | --- |
| Example 1: a Doughnut outline is one scenario with its rows' figures | 4 |
| Example 2: a Pygardon `@wip` scenario is not reported, never passed | 5 |
| Enabled in Doughnut and Pygardon | 3, 4, 5 |
| Correction: only Gherkin files carry `cases` in Open Dough's E2E proof | 1 |
| Correction: the Intent page's Proof tab of a `.feature` file lists its scenarios | 2 |

## Current decisions

- The developer gave one go-ahead on 2026-12-04 covering the release and
  the pushes to Doughnut and Pygardon.
- Cases are identified by line only; Intent names scenarios from the source
  at the shown revision.
