# Introduce Cucumber to E2E Test

**Source:** [Introduce Cucumber to E2E Test](../../seeds/SEED-405-introduce-cucumber-to-e2e-test.md#introduce-cucumber-to-e2e-test)
**Identity:** SEED-405#introduce-cucumber-to-e2e-test

## Goal and scope

Three existing E2E workflows become Gherkin features. Their scenarios run
through `npm run test:e2e` and the `e2e` CI shards beside the remaining specs,
and they bind to one shared step library. The proof record and CI proof
summary name each scenario's `.feature` file. This project's Intent
configuration declares the `.feature` files as E2E Test intent.

Excluded: converting further workflows, Cucumber in other test groups, and
Intent per-scenario case parsing or other Intent presentation changes. Intent
matches CI proof to files by path only, and a recorded `path::name` case
already finds a scenario line by name.

## Current decisions

- **Runner:** [playwright-bdd](https://github.com/vitalets/playwright-bdd)
  (`9.2.1`, peer `@playwright/test >=1.44`; this repository pins `1.65.0`).
  It generates Playwright tests from the features, so scenarios use the
  existing E2E configuration, global setup, fixtures, quiet reporter, proof
  record, HTML report and sharding. `@cucumber/cucumber` would need a second
  runner and proof format, so it is not used.
- **One shared step library** lives under `e2e/steps/`. One fixtures module
  there exports `test = mergeTests(<playwright-bdd test>, <dashboard test>)`.
  playwright-bdd requires both of these: `createBdd` refuses a test that is not
  extended from its own, and generation refuses a custom test unless a steps
  file exports `test`. Every step file is grouped by domain wording, not by
  feature, and any feature can use any step. The BDD config's `steps` glob
  covers the whole library.
- **Features sit in the feature folders** whose behavior they prove
  (`e2e/<feature>/<workflow>.feature`), as the
  [E2E placement rule](../../../e2e/README.md#placement) describes for specs. The
  converted `.spec.ts` is deleted in the same slice.
- **Generated tests** go to a git-ignored, lint-ignored output directory under
  `e2e/`. They are never intent, because minimatch without `dot` does not
  enter a dot-directory.
- **The proof record names the feature; times keep the generated label.**
  Times labels must equal the shard listing's labels (`groupSpecFiles` in
  `testFiles.mjs`, joined by `scripts/ci-shard-balance.mjs`), and the shards
  select the generated file, so a feature-named time would read as untimed.
  Matching in
  `ci-proof-fragments.mjs` and the dashboard's `ciScopeProof.ts` uses
  `location.file` only. A generated test is reported at its `.feature` file
  and scenario line, read from the generated file's `$uri` and `bddFileData`
  (`pwTestLine` → `pickleLine`). This mapping is the minimal seam that the
  framework forces in the existing reporter. It adds no wrapper to test support
  ([North Star: Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)).
- **Intent location:** the `e2e` entry moves from `kind`/`include` to
  `sources`. These are `**/*.spec.ts` and `**/*Cases.ts` as `typescript`, and
  `**/*.feature` as `gherkin`, keeping `makeMe: true` and `pageObjects: true`.
  The `sources` form has no extension filter, so its globs stay exact.
- **CI shards:** the `ci.yml` shard patterns are left unchanged unless a
  feature's generated label fails selection. Unmatched labels fall to the last
  shard (6) through `scripts/test-share-matrix.mjs`.
- North Star
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  reserves the Playwright `Given / When / Then` step style for `e2e/`. These
  slices keep Cucumber inside `e2e/` and on Playwright.

## Decisive premises and preparation observations

Observed on 2026-12-04 in the owned workspace at `0fce8df22` with `npm ci` and
a `--no-save` `playwright-bdd@9.2.1` install. A scratch feature converted
`stories/published-work-empty.spec.ts` with one step file and a single `bdd`
project in `e2e/playwright.config.ts`. Every scratch file was deleted and the
configuration was restored.

| Consuming operation | Observation and result |
| --- | --- |
| Steps reuse the dashboard fixtures (`page`, origins). | `createBdd(dashboardTest)` failed: "createBdd() should use 'test' extended from playwright-bdd". With `mergeTests(bddTest, dashboardTest)` exported from the steps file, `npx bddgen test --config playwright.config.ts` generated `.features-gen/features/published-work-empty.feature.spec.js`. |
| A scenario runs under the E2E global setup and quiet reporter, and a failing outcome is reported. | `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npx playwright test --config playwright.config.ts`, with one deliberately wrong expectation, exited 1. The output named `Published Board › An empty published backlog reads as successfully empty`, the step-definition line, and the generated line of the `Then` call. It did **not** print the Gherkin step text. Slice 1 owns the failed-step naming. |
| The CI proof attributes a scenario to its `.feature` file. | The same run's proof record had `location.file` = `…/e2e/.features-gen/features/published-work-empty.feature.spec.js:6`. Its `titlePath` was `["", "bdd", <generated path>, "Published Board", <scenario>]`. `ci-proof-fragments.mjs:51-61` files a case under that path, so today the `.feature` file would show no proof. Slice 2 owns the mapping. |
| Generation through the usual entry points. | playwright-bdd exposes generation only through its `bddgen` CLI; `defineBddConfig` only registers the config. A second scratch run had `e2e/playwright.config.ts` call `defineBddConfig({ features: "**/*.feature", steps: "steps/**/*.ts", outputDir: ".features-gen", featuresRoot: "." })`. It then ran `npx bddgen test --config <this file>` synchronously at load, guarded by an env flag and skipped in workers (`TEST_WORKER_INDEX`). It also added a `<project>-bdd` copy of each `run.projects` entry with `testDir` set to the returned directory. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES OPEN_DOUGH_E2E_PROOF_RECORD=<tmp> npm run --silent test:e2e -- stories/published-work` generated `e2e/.features-gen/stories/published-work-empty.feature.spec.js`. The spec listing selected it, and `chromium-bdd` passed the scenario. The plain `chromium` project also picked up the generated file and failed with "BDD config not found for testDir …/e2e", so the base projects must ignore the generated directory. Unobserved remainder: the direct `npx playwright test --config` from another directory, and a CI shard. Both use the same configuration load, and slice 1 runs the direct form. |
| Intent selects `.feature` files and keeps the flags. | Read only: `intent-location-settings.mjs:61-75` and `test-entry-rules-runtime.mjs` keep `makeMe` and `pageObjects` beside `sources`. `intent-location-selection.mjs:9-16` maps `gherkin` to `.feature`. Nothing reads the e2e location's `kind`. Slice 2 runs the selection on the real configuration. |

## Outside-in proof ownership

| Promise | Slice | Observable proof |
| --- | --- | --- |
| A converted feature reads as starting conditions, action and outcome, and runs through the usual E2E entry points. | 1 | The feature passes under `npm run test:e2e -- stories/` and a direct `npx playwright test --config e2e/playwright.config.ts`. The old spec is gone. |
| A failed expected outcome names the scenario and the failed Gherkin step. | 1 | A scratch wrong expectation makes the run's failure output name the scenario title and the `Then …` step text. Revert it afterwards. |
| The proof record and CI proof summary attribute each scenario to its `.feature` file under `e2e`. | 2 | Run with `OPEN_DOUGH_E2E_PROOF_RECORD` and `_TIMES`, then `ci-proof-summary.mjs` `summarize` on a fragment from that record. The file breakdown names `e2e/stories/published-work-empty.feature`. A discriminating unit case covers the reporter mapping: a generated test maps to the feature and its pickle line, and an ordinary spec is unchanged. |
| Intent declares the features as E2E Test intent and never the generated tests. | 2 | `intent-location-selection.mjs` on the real `.planning/open-dough.json` selects the `.feature` and the specs, not the generated directory. The existing Intent location backend and Distribution suites stay green. |
| One shared step library serves several features, and three workflows from at least two feature folders are converted. | 3 | Two more converted features pass through `npm run test:e2e`. At least one step wording binds in two features to one definition. Their old specs are deleted. |
| CI collects the scenarios. | 3 | After the branch CI run, the `ci-proof` summary lists each `.feature` under `e2e` as passed, with the unchanged `e2e=6:case` expectation. Intent's CI proof for one `.feature` file in the dashboard shows it passed. |

## Ordered slices

### 1. A Gherkin feature runs through the usual E2E entry points
Type: Behavior
Status: done
Proof: Convert `e2e/stories/published-work-empty.spec.ts` into
`e2e/stories/published-work-empty.feature`. Keep its assertions: empty Taken
and Backlog groups, no articles, the empty direction, the read revision and no
alert. Steps go in `e2e/steps/`. Run both entry points. Then add a scratch
wrong expectation and check that the failure output names the scenario and the
Gherkin step. Revert it.

Behavior: Given the feature and the shared steps, when a developer runs
`npm run test:e2e` (filtered or unfiltered), or the direct configuration, the
scenario is generated and runs beside the specs. This uses the existing
global setup, projects and quiet reporter. A failed outcome names the scenario
and the failed Gherkin step.

Adds `playwright-bdd` as a pinned devDependency. Generation runs at
configuration load, before the spec listing. Each selected project gains a
`-bdd` copy whose `testDir` is the generated directory, and the base projects
ignore that directory (premise above). The generated directory is git- and lint-ignored.
The quiet reporter names a failed BDD step from the failing `test.step` title.
Update `e2e/README.md` placement and running text for features.

Learnings: the direct `--config` form from `dashboard/` generates and runs the
scenario under `chromium-bdd`, which settles the premise remainder. bddgen
loads the same config, so `OPEN_DOUGH_E2E_BDDGEN` guards against recursion;
the config runs the installed `bddgen` bin with `process.execPath`. Scenario
state lives in a scenario-scoped fixture object with methods (`published` in
`e2e/steps/fixtures.ts`), because lint forbids assigning to a fixture
parameter. A failing scenario's title still repeats the generated path; slice 2
maps it to the `.feature`. Full E2E (795), dashboard backend (2329) and
frontend (1132) passed locally under `caffeinate -s -i` with bash 5.

### 2. Proof and Intent attribute scenarios to their feature files
Type: Behavior
Status: done
Proof: As mapped above. Add the reporter mapping case beside the existing
proof-record tests, apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md),
then run the selection check and the CI proof summary on a real record.

Behavior: After an E2E run, the proof record names a scenario's
`.feature` file and scenario line. A CI proof fragment files the case under
`e2e/<feature>/<workflow>.feature`. Intent's E2E Test location lists the
`.feature` files (Gherkin-highlighted) beside the specs, and the generated tests
are not listed.

Learnings: playwright-bdd exports no reader for generated files, and importing
one registers its tests, so `dashboard/test-support/support/featureLocations.ts`
reads the `// Generated from:` line and the `bdd-data` markers. It throws on a
generated file it cannot read. The quiet reporter uses the same mapping, so a
failure reads `FAIL: e2e/stories/published-work-empty.feature:3 › Published
Board › …`. Every spec's FAIL and PRINTED lines dropped the repeated file
title (`scripts/ci-repeat.sh` still parses them). The proof record's
`titlePath` still holds the generated suite title; matching ignores it. A local
`ci-proof-summary.mjs summarize` needs `--part 1 --of 1`, `--expect`,
`--repository`, `--run-id` and `--attempt`.

### 3. Three workflows share one step library and CI collects them
Type: Behavior
Status: done
Proof: Convert `e2e/navigation/story-url-history.spec.ts` and
`e2e/configuration/system-settings-usage-period.spec.ts`, reusing step
wording across features where the meaning matches. Their page objects stay the
only place that knows the controls. Publish the branch and read the
`ci-proof` summary and the dashboard's Intent CI proof for a `.feature`.

Behavior: Three features from three feature folders run locally and in the
`e2e` CI shards. A step wording used by two features binds to one definition.
The CI proof summary and Intent show each feature's scenarios as passed.

Learnings: `Then the Board names <project>'s published revision` binds once in
`e2e/steps/publishedBoard.ts` and serves the empty-Board and story-URL
features. `published` now holds one revision per project. Scenario tags
(`@wide-board`, `@new-york-time`) set the browser options in
`e2e/steps/fixtures.ts`, replacing a spec's `test.use`. The usage machine
closes in its fixture teardown. The local focused run passed 113 tests. All
three generated features list only on e2e shard 6/6, because no `ci.yml`
pattern matches `.features-gen`; selection does not fail, so `ci.yml` stays
unchanged. Named follow-up from the refactor pass: about ten E2E files repeat
`remoteBranchHead(gitHubRepositoryUrl(repo), "refs/heads/main", …)` and could
share one routed-trunk reader in `dashboard/test-support`.
CI run 47242320136 failed in two Distribution local-suite tests: bddgen's load
of the config prepared a whole run, which took repository admission and resolved
global setup and the reporter. Now bddgen's load (`OPEN_DOUGH_E2E_BDDGEN`) only
declares the features. The local check after slice 1 had skipped the
Distribution group, and `lint --authored` does not typecheck e2e step files.
The commit hook does.
Hosted proof: CI run 47248350090 on `b95abf0ff` succeeded with
`e2e=6:case`. Its `ci-proof` summary lists all three `.feature` files under
`e2e` with 1 passed each and no `.features-gen` path. The dashboard's
`owningEntryOf` and `unitResultsAt` (`dashboard/src/ciScopeProof.ts`), run on
that summary, give each feature 1 passed in the `e2e` entry. The rendered
dashboard follows trunk, so it shows them after landing.

## Verification and delivery

- Apply the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  to every failure, and carry it by link into every delegation and repair
  handoff. Apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and
  [page-object selection](../../../.agents/skills/dough-page-objects/SKILL.md)
  before authoring steps or tests. Keep default test timeouts and never use
  `test.slow()`.
- Focused local proof:
  `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- <feature folder>/`.
  Slice 2 adds `bash scripts/test.sh` on the touched Distribution tests.
- Slice 1 changes the shared E2E configuration and the reporter that every
  browser group uses. Before publishing, run the full E2E suite and the
  dashboard backend and frontend groups locally. Use a fully awake Mac on AC
  power with Homebrew bash 5, under `caffeinate -s -i`. Apply the project
  [post-change refactor](../../../.agents/skills/dough-post-change-refactor/SKILL.md)
  for each slice.

## Plan review

Slice-plan refinement was not needed. Each slice owns separate promises with
discriminating proof:

- Slice 1 holds the runner and entry points.
- Slice 2 holds the attribution seam and Intent configuration.
- Slice 3 holds the reuse and CI collection.

The generation premise was observed through `npm run test:e2e`. No remaining
slice-specific concern was found.

## Execution complete

Product advice: no change to the queue. The three features pass in CI and Intent
attributes them to their `.feature` files. Converted assertions match the old
specs, and nothing still names the deleted specs. For later conversions:

- Every generated feature lists only on e2e shard 6/6. Add a `ci.yml` pattern
  for `e2e/.features-gen/` once more workflows convert.
- Many specs already title `test.step` calls `Given/When/Then …`. They are the
  natural next candidates.
- About ten E2E files repeat the routed-trunk read
  (`remoteBranchHead(gitHubRepositoryUrl(repo), "refs/heads/main", …)`). This
  predates the story. A shared reader in `dashboard/test-support` is an optional
  follow-up.
- The rendered Intent view of a `.feature` file is observable only after
  landing.

Process review is deferred to wrap-up's Intent Coverage check.
