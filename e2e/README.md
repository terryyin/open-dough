# E2E Test

Representative Open Dough product workflows live here: each starts from a
supported entry point, crosses the participating components and asserts an
observable product outcome. The dashboard page is the common entry point; a
workflow beginning elsewhere, such as a command an installed project runs,
belongs here too when its outcome needs the same real components.

## Real and substituted

What is real in every workflow: the built dashboard served by its own
preview (or development) server, the server's local read boundaries and
backlog interpretation, real Git repositories and origins, the files the
dashboard keeps under HOME, and the processes it launches.

What is substituted, and only at the product's external boundaries:

- GitHub, through the synthetic `gh` (`../dashboard/test-support/fixtures/fake-gh`)
  answering from each test's own fake GitHub
  (`../dashboard/test-support/support/fakeGitHub.ts`), which also stands in for
  GitHub's avatar host;
- the native agent hosts, through the synthetic `claude`, `codex` and
  `cursor` protocol stand-ins (`../dashboard/test-support/support/fakeClaude.ts`,
  `fakeCodex.ts` and `fakeCursor.ts`). They
  keep these workflows deterministic; they are not native skill-use
  acceptance, which remains with
  [ADR 0005](../docs/adrs/0005-cross-tool-validation-accepted.md);
- production deployments, through the watcher chains' own deployment
  fixtures (`runtime/production-watcher*.spec.ts`).

These hold for every workflow here; a spec's header names any boundary it
adds or replaces, such as a held answer, an injected fault or a second server.

Released Open Dough has one journey here,
`launches/released-installation-preparation.spec.ts`: the queued project's
origin holds the complete installation pinned tag `v0.3.97`'s own installer
writes, and a dashboard Codex preparation start runs its installed command.

## Placement

A workflow goes in `<feature>/<workflow>.spec.ts` under the feature folder
whose behavior it proves; a module that registers its cases lives beside it.
A check whose assertions are presentation, interaction or UI-recovery details
that controlled answers can supply belongs in
[Dashboard Frontend Test](../dashboard/frontend-tests/README.md); a server
variant, failure or test-runtime contract at a stable boundary belongs in
[Dashboard Backend Test](../dashboard/backend-tests/README.md).

Workflows reuse fixtures and page objects from [Dashboard Test Support](../dashboard/test-support/)
and the shared MakeMe builders. Waits, clocks and fake GitHub answers are the
helpers a workflow imports.

A workflow may instead be a Gherkin feature, `<feature>/<workflow>.feature`,
in the same feature folder. Its `Given`, `When` and `Then` lines read as the
starting conditions, the action and the outcome. They bind to the one shared
step library in `steps/`, grouped by domain wording rather than by feature,
so any feature uses any step. `steps/fixtures.ts` exports the `test` every
step binds to, with the same fixtures a spec uses, and steps reach the page
only through the page objects. What one step leaves for a later one lives in
a scenario-scoped fixture there, and a scenario's tag, defined there, sets
the browser options a spec would set with `test.use`.

## Running

`npm run test:e2e` runs only this group from its own configuration
(`playwright.config.ts`). Its global setup
(`../dashboard/test-support/support/e2eGlobalSetup.ts`) runs the fixture executables
once, gives the run a GitHub request root that admits no owner, and registers
the artifacts workflows request: the app build, the server bundle, the
installed start origins, the published main sources and the story-columns
history. The serial production chains queue first as the
`chromium-deployments` project beside the `chromium` rest. Loading the
configuration generates the features' tests (playwright-bdd) into the
git-ignored `.features-gen/`; each project's `-bdd` copy runs them, and a
failed one names its scenario and the failed Gherkin step. The run reads its
own `OPEN_DOUGH_E2E_SPLIT`, `_TIMES`, `_PROOF_RECORD` and `_DEADLINE_MS`,
keeps a failed run in `test-results/<start time>/` here, and takes local
full-suite admission only when unfiltered. Select files or tests as usual,
for example `npm run test:e2e -- launches/ --grep 'Start'`; a direct
`npx playwright test --config <repository>/e2e/playwright.config.ts` behaves
the same from any working directory. Its listing and times name specs
relative to this directory; proof records name
them as `e2e/<path>`.

CI runs this group as its own producer, the `e2e` job's shards
(`.github/workflows/ci.yml`), and publishes their cases under
the **E2E Test** entry (`e2e`). Its shard count, settings and shard
patterns change without touching the other groups'.
