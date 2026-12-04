# Publish Cucumber scenario proof from Doughnut and Pygardon

**Identity:** SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon
**Source:** [Story](../../seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#publish-cucumber-scenario-proof-from-doughnut-and-pygardon)
**Status:** awaiting story refinement — not ready for slice-plan refinement or execution

Split on 2026-12-04 from
[plan 973](../973-show-intent-proof-for-cucumber-scenarios/PLAN.md)
(SEED-463#show-intent-proof-for-cucumber-scenarios) at its slice 4. Slices 1,
2 and 3 here were that plan's slices 5, 6 and 7, kept as provisional input.
They need that story's `--by-case` collector on `main` before slice 1 can
release it. Resume through story refinement and plan realignment.

## Goal and scope

Doughnut and Pygardon publish the scenario breakdown for their Gherkin
entries, so Intent's Proof tab lists each of their scenarios with its own CI
outcome and runtime. Included: a release with the shared support, both
clients' installation refresh, Cucumber converters and fragment calls.

Gates: the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies to every failure, including client CI failures.

## Decisive premises

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Cucumber's message report gives each pickle's line, and an outline's example rows have their own lines. | Doughnut and Pygardon both pin `@cucumber/cucumber` 13.3.0. In job scratch, `cucumber.js --dry-run --format message:out.ndjson` on a feature with one scenario (line 3) and an outline (line 6, rows at 11 and 12), using Pygardon's installed binary. | Pickles carry `location.line` 3, 11 and 12 with `uri`, and `astNodeIds[0]` is the scenario's id. Slices 2 and 3 name `path:<pickle line>`; Intent assigns lines 11 and 12 to the outline at line 6. A dry run reports no outcomes; the converters already read outcomes from the same envelopes. |
| Both clients convert their Cucumber report into `<status>\t<path>` outcome lines for `fragment --outcomes --unit case --by-file`. | Read `origin/HEAD` on 2026-12-04: Doughnut `scripts/ci/ci-proof-outcomes.mjs` (`cucumber` format, `pickle.uri`) through `.github/ci_proof_fragments/action.yml`; Pygardon `infrastructure/ci/test-case-outcomes.py` for `e2e_test/features` through `infrastructure/ci/emit-ci-proof-summary.sh`. | Each client changes one converter and its Cucumber fragment call (Pygardon's `collect_report` shares `write_case_fragment` with Vitest, so the flag is passed for the Cucumber call only). Pygardon's `e2e_test/packaged/features` publishes no proof today and stays out. |

## Ordered slices

### 1. Release the shared support and refresh client installations
Type: Behavior
Status: planned

Behavior: a new Open Dough release carries the `--by-case` collector and its
guidance; Doughnut and Pygardon have it installed.

Use [release-and-update-clients](../../../.agents/skills/release-and-update-clients/SKILL.md).
The developer's go-ahead for the release and the client pushes of slices 1
to 3 was given on 2026-12-04 (Current decisions).

Proof: the release tag, and each client's installed
`dough-test-optimization/scripts/ci-proof-fragments.mjs` accepting
`--by-case` on a two-line outcomes sample.

### 2. Publish Doughnut's scenario breakdown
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

### 3. Publish Pygardon's scenario breakdown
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
| Example 1: a Doughnut outline is one scenario with its rows' figures | 2 |
| Example 2: a Pygardon `@wip` scenario is not reported, never passed | 3 |
| Enabled in Doughnut and Pygardon | 1, 2, 3 |

## Current decisions

- The developer gave one go-ahead on 2026-12-04 covering the release and
  the pushes to Doughnut and Pygardon.
- Cases are identified by line only; Intent names scenarios from the source
  at the shown revision.
