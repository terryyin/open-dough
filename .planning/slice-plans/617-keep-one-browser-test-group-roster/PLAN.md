# Keep one browser test group roster

**Identity:** SEED-334#keep-one-browser-test-group-roster
**Source:** [Minimal correction story](../../seeds/SEED-334-product-wide-end-to-end-tests.md#keep-one-browser-test-group-roster)

## Goal and scope

Make the browser test group roster
(`dashboard/test-support/support/browserTestGroups.mjs`: E2E Test, Dashboard
Frontend Test, Dashboard Backend Test) the one home every group list reads,
name the product-wide helpers by group instead of dashboard, and evaluate the
workflow setup guard on each CI producer workflow on its own.
Behavior-preserving: every group's selection, settings, outputs, shards, CI
inputs and proof entries stay as they are.

Excluded: adding or removing a group, new runners or CI jobs, new workflow
step assertions beyond the existing guard, speed work, the per-group test
READMEs (their placement guidance is current), and rewriting historical
records, findings, `docs/maintainer/`, `DearDough.md`, `CHANGELOG.md`,
`Distribution/evaluation/cases/` or `Distribution/tests/support/fixtures/`.

## Provenance and current findings

The completed execution of
SEED-334#run-and-observe-product-wide-end-to-end-tests (story section and
plan 608 recoverable at `125c45649fa587c78ed7445deff35db87604489d`; claim
`a9ddb54a786d7d64d2bf63500f93cec1c9c5952d`) left this residue. Rechecked at
`141b44dcb` on 2026-12-03, after `cfa20d7a6` delivered the roster module,
SEED-334#retire-dashboard-integrated-ui-test retired the interim group and
SEED-413 moved the frontend and backend groups onto Vitest:

1. **Group lists still hard-coded beside the roster.**
   - `dashboard/test-support/support/proofRecordRun.ts:87`: the regex that keeps
     every group's split, proof record and times out of nested proof runs still
     names the retired `INTEGRATED` group, showing the drift.
   - `scripts/dashboard-repeat.sh:40-41` (accepted commands) and `:133-135`
     (cleared split and deadline settings).
   - `scripts/ci-container.sh:24-28` (`dashboard_steps`), whose literal
     `Distribution/tests/ci/ci-container-workflow.sh` parses with `stated`
     and compares with the workflows.
   - `Distribution/tests/support/local-test-suite-fixtures.mjs:64-66`
     (cleared splits in `launch`).

   `groupRunnerExamples.ts` is already keyed to roster entries.
   `ci-browser-groups.test.mjs` joins roster entries only to the sharded
   `ci.yml` callers (`browserGroupConfigs.mjs`). A roster entry without a CI job,
   or without a `package.json` script, passes it.
2. **Dashboard names on product-wide helpers.**
   - `scripts/dashboard-repeat.sh` (`DASHBOARD_REPEAT_SUITE`/`_INSTALL`,
     `dough-dashboard-repeat` work directory) repeats any group, including
     `test:e2e`. It is tested by `Distribution/tests/test-runner/dashboard-repeat.sh`
     and referenced in `Distribution/tests/test-environment.md:68-70`.
   - `scripts/ci-container.sh --dashboard` runs every group
     (`Distribution/tests/ci/ci-container.md:9,109`).
   - `testFiles.mjs` `dashboardSpecFiles`, `dashboardTestMatch` and
     `dashboardTestProjects`, and `fullSuiteSelection.mjs`
     `fullDashboardSuite`, serve the E2E group and the Vitest groups.
   - `ci-container.md:99-102` still names the retired `dashboard/tests/` and
     `dashboard/playwright.config.ts`.

   `scripts/dashboard-group-run.mjs` runs only the two dashboard groups and keeps
   its name.
3. **Setup guard concatenates the workflows.**
   `Distribution/tests/native-harness/native-setup.sh:204-213` concatenates
   `ci.yml` and `browser-test-group.yml` before
   `native_workflow_cache_guard`, so one file's cache steps satisfy its
   `caches == 0` check for the other.

## Decisions and preserved proof

- The roster stays the dependency-free module it is. Configurations, the
  proof-run filter, the repeat helper, the container diagnostic and the test
  fixtures read it. `runnerVariables` (`runnerConfig.mjs`) stays the one rule
  for setting names. Do not introduce a runner framework or new wrappers in
  `dashboard/test-support/`. The Architectural North Star bounds that.
- `ci-browser-groups.test.mjs` keeps proving the `ci.yml` callers, inputs and
  shard counts. Extend it so the roster's jobs equal the `ci.yml` browser jobs
  (sharded callers and the standalone `dashboard-frontend`), and each roster
  command is a `package.json` script. `ci.yml` keeps literal inputs because
  Actions cannot import the roster.
- `ci-container.sh` composes its group commands from the roster.
  `ci-container-workflow.sh` then compares the roster's commands, not the
  literal, with what the workflows run.
- Renames:
  - `scripts/browser-group-repeat.sh` and its test
    `Distribution/tests/test-runner/browser-group-repeat.sh`, with
    `BROWSER_GROUP_REPEAT_SUITE`/`_INSTALL` and a `dough-browser-group-repeat`
    work directory.
  - `ci-container.sh --browser-groups`.
  - `groupSpecFiles`, `groupTestMatch`, `groupTestProjects` and
    `fullGroupSuite`.

  Update every live caller and reference. The exclusions keep their names.
- Keep the duplicated workflow setup steps, because YAML anchors do not cross
  workflow files. Guard each file instead by running the existing guard once
  per workflow. `native-setup.sh` is 247 lines. If the per-file guard would
  take it past 250, move the guard call into
  `Distribution/tests/ci/ci-container-workflow.sh` (112 lines).
- Files near the 250-line limit: `runnerConfig.mjs` (241) and
  `native-setup.sh` (247). Renames and derivations must not grow them past 250.
- ADRs: [0001](../../../docs/adrs/0001-ubiquitous-language-accepted.md)
  supports group names over dashboard names.
  [0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  evidence distinctions are untouched: no proof entry, part or reader changes.
  [0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md) bounds
  the gain to fewer coordinated edits with equal protection. No conflict.

## Decisive premises

All observations below ran at `141b44dcb` on 2026-12-03 in this workspace, on AC power, at load 8–18.

| Premise and consuming observation | Result and remainder |
| --- | --- |
| Current roster copies (slice 1) | `git grep` for the three prefixes, the three npm commands and `INTEGRATED` outside the exclusions found exactly the locations in finding 1. Other hits read the roster already or name one group's setting as a case input. |
| Shell helpers can read the roster without dependencies (slices 1 and 2) | `node --input-type=module -e 'const m = await import("./dashboard/test-support/support/browserTestGroups.mjs"); …'` printed the three commands and prefixes in 0.2 s, before `npm ci` and without side effects. |
| Selection baseline to preserve (all slices) | `npx playwright test --config e2e/playwright.config.ts --list --reporter=list` gave "Total: 799 tests in 438 files". `npm run --silent test:dashboard:frontend -- --list` gave 979 ` › ` lines over 374 distinct spec paths. `npm run --silent test:dashboard:backend -- --list` gave 1,801 over 663. Trunk changes move these, so execution retakes them on its starting revision and compares after each slice. |
| Focused proof runs green before edits (all slices) | `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES PATH="/opt/homebrew/bin:$PATH" caffeinate -s -i bash scripts/test.sh Distribution/tests/support/ci-browser-groups.test.mjs Distribution/tests/support/browser-group-shards.test.mjs Distribution/tests/test-runner/dashboard-repeat.sh Distribution/tests/ci/ci-container.sh Distribution/tests/ci/ci-container-workflow.sh Distribution/tests/native-harness/native-setup.sh Distribution/tests/support/local-test-suite-focused-runners.test.mjs` exited 0 in 11 s. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- runtime/runner-ownership.spec.ts intent/proof-record-entry.spec.ts runtime/dashboard-scheduling.spec.ts` passed 8 of 8 tests in 3 files, in 20 s. |
| The concatenated guard masks a workflow that drops its cache steps, and a per-file guard catches it (slice 3) | A scratch copy of `browser-test-group.yml` was written to the job tmp directory with both `Cache …` steps removed. `native_workflow_cache_guard` on `ci.yml` concatenated with that copy exited 0. The guard on the copy alone exited 1. Each real workflow alone exits 0. |

## Ordered slices

### 1. Derive every browser test group list from the roster
Type: Structure
Status: done
Proof:
1. First extend `dashboard/backend-tests/intent/proof-record-entry.spec.ts`. A
   proof subprocess started with every roster group's split, proof record and
   times inherited from the parent environment (not passed as explicit child
   env) must receive none of them. Record that it passes on the current
   hard-coded filter. In a scratch edit, drop `E2E` from that filter and record
   that the test fails. Then restore the filter.
2. Extend `ci-browser-groups.test.mjs` as in Current decisions. Add a negative
   case: a roster entry missing from `ci.yml` fails it.
3. After the derivation, run:
   - the focused command and the backend trio above;
   - the three listings, which must equal those retaken at the starting
     revision;
   - `npm run lint`;
   - `npm run typecheck:dashboard`.

Structure: Replace the four copies in finding 1 with roster reads. The repeat
helper refuses a command outside the roster and clears every roster group's
split and deadline. The container diagnostic runs each roster group's command.
`ci-container-workflow.sh` compares those commands with the workflows. No
selection, setting name, output path, CI input or proof entry changes.

Result: the proof-run filter, repeat helper, container diagnostic and test
fixtures read the roster. `proof-record-entry.spec.ts` "a proof run inherits no
browser test group's split, proof record or times" passed on the old filter and
failed with `E2E` dropped. `ci-browser-groups.test.mjs` proves the roster
equals ci.yml's browser jobs and package.json scripts, with the missing-job
negative case. `ci-container-workflow.sh` now captures the steps
`ci-container.sh --dashboard` hands to a stand-in `docker` and compares them
with the workflows (it fails when the type-check step is dropped). Focused
command, backend trio (9/9), listings (unchanged; frontend `--list` order
varies, compare sorted), lint and typecheck passed. Guidance text in
`Distribution/evaluation/native-setup.md` "Repeated checks" lists the group
commands for a person to run; it is not a group list a helper reads, so it
stays.

### 2. Name product-wide helpers by group
Type: Structure
Status: done
Proof:
1. Search the removed names (`dashboardSpecFiles`, `dashboardTestMatch`,
   `dashboardTestProjects`, `fullDashboardSuite`, `dashboard-repeat`,
   `DASHBOARD_REPEAT`, `--dashboard`) outside the exclusions. The search must
   find no live hit.
2. Run the focused command with `Distribution/tests/test-runner/browser-group-repeat.sh`
   in place of the old repeat test, plus
   `Distribution/tests/support/browser-group-shards.test.mjs`,
   `dashboard-declared-shards.test.mjs`, `dashboard-test-files.test.mjs`,
   `local-test-suite.test.mjs` and `Distribution/tests/ci/ci-shard-balance.sh`.
3. Run the backend trio, the three listings (unchanged), `npm run lint` and
   `npm run typecheck:dashboard`.

Structure: Apply the renames in Current decisions to the helpers, their
callers and the live references in finding 2. Replace
`ci-container.md`'s retired `dashboard/tests/` and
`dashboard/playwright.config.ts` example with the current E2E spec and
configuration.

Result: the renames apply to every live caller; `ci-container.sh`'s internal
names follow the flag (`BROWSER_GROUP_STEPS`). `ci-container.md` step 4 runs
`e2e/stories/story-readiness-accessible.spec.ts` with `--grep` on its test
title, since `--grep` matches test titles, not steps (it lists 1 test). The
removed-name search finds no live hit. Focused command, backend trio (9/9),
the extra consumers (`ci-container-admission.test.mjs` and four backend
files, 17/17), unchanged listings, lint and typecheck passed.

### 3. Guard each CI producer workflow's setup on its own
Type: Structure
Status: done
Proof:
1. Run `native_workflow_cache_guard` once per workflow file instead of on
   their concatenation.
2. On an owned scratch copy of `browser-test-group.yml` with its `Cache …`
   steps removed, observe that the new check fails, while the old concatenated
   check passed (premise row). Restore the copy.
3. Run `bash scripts/test.sh Distribution/tests/native-harness/native-setup.sh
   Distribution/tests/ci/ci-container-workflow.sh Distribution/tests/ci/ci-container.sh`
   and `npm run lint`.

Structure: Evaluate the guard on `ci.yml` and `browser-test-group.yml`
separately, in `native-setup.sh` or in `ci-container-workflow.sh` under the
line-limit decision. The guard's rules stay as they are.

Result: `native-setup.sh` (248 lines) runs the guard once per workflow. On a
scratch `browser-test-group.yml` without its `Cache …` steps, the guard on
`ci.yml` concatenated with it exited 0 and on the copy alone exited 1; both
real workflows exit 0. The three tests and `npm run lint` passed. Refactor
pass skipped: the edit is the slice's subject test, and the guard has no other
caller or representation.

## Execution complete

Product advice: no change. The roster is the one home every group list reads,
and the helpers carry group names; nothing learned here changes SEED-334's
remaining direction.

## Verification and delivery gates

Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written, including failures attributed to earlier work and CI failures on
published revisions
([AGENTS.md — Failing and flaky tests](../../../AGENTS.md#failing-and-flaky-tests)).

Before editing tests, run the installed `test-entry-rules.mjs` on the exact
paths. MakeMe applies to `Distribution/tests/` and the dashboard roots, and page
objects to the browser roots. Do not use wall-clock sleeps, `test.slow()` or
suite, file, group or hook timeouts.

A delegated focused proof command starts with
`npm run --silent lint -- --authored &&`. Search removed names and literals
under the installed
`dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect`.
Run the independent post-change refactor before each commit.

No whole local suite is required: `runner-ownership.spec.ts` drives every
group by npm and direct configuration. Hosted CI runs all three producers on
the published candidate, and that is the all-group proof.

Local gate: run long macOS checks from a fully awake machine on AC power under
`caffeinate -s -i`. Inspect load and memory before the browser runs.

## Plan concern assessment

Refinement was not needed: there are three behavior-preserving slices, each
with one concept, an existing proof seam and a short loop. This review found
no remaining slice-specific concern. This correction is planned only. It
grants no Take or execution.
