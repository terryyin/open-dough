# Run the entire Dashboard backend unit suite on Node Vitest

**Identity:** SEED-413#retire-legacy-dashboard-backend-runner

**Source:** [Run the entire Dashboard backend unit suite on Node Vitest](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner)

## Goal and scope

Dashboard Backend Test runs on one Node Vitest path, locally and in CI, with
the same selection, sharding, timing, failure and proof-record contracts.
No legacy runner remains for new backend specs to land on.

The story records its three product suppliers in the seed:
[GitHub failure evidence](https://github.com/terryyin/open-dough/blob/943f149245c3d1a7e79c7f96ae5f249a25e78ab1/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-failure-evidence-via-vitest),
[shared GitHub reads and the revision stream](https://github.com/terryyin/open-dough/blob/83b053ca1d50259f7a4add95642c0d6e3213f51b/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#shared-github-reads-and-revision-stream-via-vitest)
and [routed-origin CI and start origins](https://github.com/terryyin/open-dough/blob/c774e1219cd1144a7d8ee45d2bb97f915fbe66b3/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#routed-origin-ci-and-start-origins-via-vitest).
This plan owns the seven runner and fixture specs left at the 1 December
2026 recount (`2f290065d`), the runner removal, and any legacy backend spec
added after that recount without another owner.

Exclusions:

- Product specs owned by the three suppliers.
- The E2E Playwright runner, `runnerConfig.mjs`'s `prepareFocusedRun`, the
  Playwright fixtures E2E still uses (`pageTest.ts`, `dashboardTest.ts`,
  `preparationPage.ts`), and the run lifecycle (`runLifecycle.ts`,
  `runProcesses.ts`).
- Type-only `@playwright/test/reporter` imports in
  `intent/proof-record-{storage,verdict}`, `intent/spec-times` and
  `runtime/quiet-reporter`. Those Node Vitest specs prove the reporter that
  E2E's Playwright run loads, and they need no backend Playwright runner.
- `.github/workflows/ci.yml` (287 lines, over the 250-line check). The
  `dashboard-backend` job's `html-report: true` stays: the reusable
  workflow's upload (`browser-test-group.yml:187`,
  `if-no-files-found: ignore`) finds no report once the group has no
  Playwright config. Removing that line needs the file's cohesive
  reorganization, which belongs to its own story.

## Key examples

1. The unfiltered backend command lists every backend spec as Node Vitest.
   Its proof record carries each case with its time, and nothing starts
   Chromium for the backend group.
2. A spec filter, or a CI shard of the `dashboard-backend` job, runs exactly
   its matched cases. The shards together select the full suite once, and
   spec times attribute each case to its file.
3. A deliberate failing specimen fails the command, and the proof record
   carries it as failed with its diagnostics.
4. A backend spec written against the Playwright fixtures after cutover
   fails the backend run instead of going unselected. A silently skipped
   case loses its proof.

## Architecture

- [North Star: Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  The slices delete `dashboard/backend.playwright.config.ts` and the backend
  dual-runner glue in `scripts/dashboard-group-run.mjs` and
  `scripts/retained-playwright.mjs`. They move the three Playwright-only
  helper proofs to `e2e/`. `groupVitest.mjs`, `groupOutputs.mjs` and
  `groupSelection.mjs` keep the parts that serve the single Vitest path for
  both Dashboard groups, and lose their Playwright-only branches. This
  realizes the topic's backend half, so wrap-up retires that half.
- [North Star: Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  The changes remove test support only, apart from the moved E2E specs.
- PFE: the frontend runner retirement
  ([plan 800](https://github.com/terryyin/open-dough/blob/1883db7cd266638395d982743671f9359b94253e/.planning/slice-plans/800-run-the-entire-dashboard-frontend-unit-suite-on-vitest/PLAN.md),
  commit `1883db7cd`) already made the shared group run treat a group
  without `config` as Vitest-only. That run refuses any selected file
  without a Vitest import (`scripts/dashboard-group-run.mjs:202-209`).
  Reuse it as is. It delivers key example 4 with no new code.

## Current decisions

- `run-processes.spec.ts` keeps its outer case on Node Vitest. Its inner run
  stays Playwright, because it proves the E2E runner's process teardown.
  Each case starts a nested Playwright run (5–11 s), so it sets its own
  60 s timeout inside the case (AGENTS.md permits a per-test override only
  when essential). The `Dashboard Backend Test:` variant runs
  `backendGlobalSetup.ts` as a Playwright global setup. That setup path is
  removed in slice 5, so slice 5 retires the variant and keeps the E2E
  variant.
- `proof-record-entry.spec.ts` nests the E2E quick case
  (`e2e/runtime/browser-identity.spec.ts`, its full title) for both the npm
  and direct-config entries, with E2E's split, proof-record variable and
  config. Its promise is Playwright proof-record opt-in, which only E2E keeps.
- `groupRunnerExamples.ts` names the backend group's Vitest example,
  `agent-launch-options-rules.spec.ts`. Its entries carry only group, name
  and spec: `runner-ownership.spec.ts`, their one reader, uses no config,
  project or grep, so slice 3 removed those fields.
- `landed-ci-server-lifetime.spec.ts` proves `landedCiHistoryTest.ts`.
  At `2f290065d` that fixture has no other spec consumer. A comment in
  `runtime/test-preparation-boundary.spec.ts` names it, and Distribution's
  `landedCiHistoryTestData.mjs` is a different module. If the recount
  confirms this, the case and the fixture retire together. A new consumer
  keeps them, converted to Node Vitest.

## Decisive premises

| Consumer and premise | Observation and result | Unverified remainder |
| --- | --- | --- |
| Slice 5 and example 4: with no `config` on `backendGroup`, the backend command refuses a selected spec that lacks a Vitest import, and it runs Vitest specs with a proof record. | Scratch at `2f290065d`: removed `config: "backend.playwright.config.ts"` from `dashboard/test-support/support/browserTestGroups.mjs`. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-options-rules.spec.ts` exited 1 with `test:dashboard:backend requires a Vitest import in: dashboard/backend-tests/launches/agent-launch-options-rules.spec.ts.` The same command on `launches/agent-launch-options-boundary.spec.ts` with `OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD` set passed 12/12 and wrote its Vitest report. Reverted. | None. |
| Slice 2: `private-http-stand-in-runner.spec.ts` runs on Node Vitest with only its import changed. | Scratch at `2f290065d`: swapped `pageTest.ts` for `vitest` and ran `npm run --silent test:dashboard:backend -- <both observation specs> --workers=1`. All 4 stand-in cases passed. Reverted. | None. |
| Slice 2: `run-processes.spec.ts` runs on Node Vitest once its cases carry their own timeout. | Same scratch: all 5 cases failed only with `TestTimeoutError` at Vitest's 5 s default. With each case at 60 s (a scratch wrapper around `test`), all 5 passed, 5.4–11.2 s each, 40.6 s in total, at load about 5. Reverted. | None. |
| Slice 1: the three helper specs pass under the E2E runner from `e2e/observation/`. | Scratch at `2f290065d`: copied `control-reachability-observation`, `observation-measurements` and `touch-reading-observation` to `e2e/observation/zz-scratch-*.spec.ts`, rewrote `../../test-support/` to `../../dashboard/test-support/`, and ran `OPEN_DOUGH_E2E_PROOF_RECORD=<file> npm run --silent test:e2e -- e2e/observation/zz-scratch-*.spec.ts --workers=2`. Exit 0. The proof record showed `selectedCount` 11, all passed, `runnerStatus` and `strictStatus` passed. Removed. | None. |
| Slice 3: the options specimen runs on Node Vitest, and runner-ownership passes with it. | Scratch at `2f290065d`: swapped its import to `vitest`. In one backend command it passed 17/17, and `runtime/runner-ownership.spec.ts` passed 4/4. Reverted. | None. |
| Slice 3: `proof-record-entry.spec.ts` keeps its promise with the E2E quick case as its nested target. | First scratch, with the backend specimen on Vitest: both entries failed, the npm entry on non-empty stdout (Vitest's listing) and the direct entry on exit 1. Second scratch, retargeted to `runtime/browser-identity.spec.ts` with E2E's split, record variable and config: every assertion before the title check passed for both entries (exit 0, empty stdout and stderr, completed record, E2E config, `chromium` project, target location). The title check failed only because the scratch named a substring, not the case's full title. Reverted. | The full-title assertion. The case title is `the dashboard's tab, bookmark and touch icons are Open Dough's supplied exports`. |
| Slice 6: a controlled Distribution fixture can run the backend group runner (`runDashboardGroup` with a controlled Vitest config) and observe its admission while focused and listing runs stay independent. | Scratch at `b37e9b947`, outside the checkout under the job directory: a Git repository holding the import closure of `scripts/test-backend.mjs` (`test-share-{matrix,declaration}.mjs`, `dashboard-group-run.mjs`, `retained-playwright.mjs`, `local-test-suite.mjs`, `local-test-processes.mjs`, `spec-times-format.mjs`, and `browserTestGroups`, `testFiles`, `suiteDeadline`, `fullSuiteSelection`, `runnerSettings`, `groupSelection`, `groupOutputs`, `groupProof`, `proofRecordTypes.ts`, `groupVitest` from `dashboard/test-support/support/`), with `config` removed from `backendGroup`, a one-share `dashboard-backend` job in `ci.yml`, a controlled `dashboard/backend.vitest.config.mts` (`include: ["dashboard/backend-tests/**/*.spec.ts"]`, `includeTaskLocation`, Node environment) and a `needle` probe spec that waits for `$OBSERVE/release`. Vitest resolves through a `node_modules` symlink to the installed packages; one link in the directory that holds both the main checkout and its linked worktree serves both. `node scripts/test-backend.mjs` from the linked worktree passed 1/1 and wrote its proof record. While an unfiltered run waited on its probe, `refs/dough/local-test-suite` named its pid; `-g needle` (exit 0) and `--list` (exit 0, `[node] › backend-tests/probe.spec.ts:4:1 › needle`) completed beside it; the unfiltered run exited 0 and the ref was gone. `-t` is refused as unsupported, so the focused case uses `-g`. Removed. | None. |

## Ordered slices

### 1. Prove the Playwright page helpers in E2E

Type: Structure (enables slice 5)
Status: done
Estimate: 15 active minutes

Structure: move `control-reachability-observation.spec.ts`,
`observation-measurements.spec.ts` and `touch-reading-observation.spec.ts`
from `dashboard/backend-tests/observation/` to `e2e/observation/`, and
rewrite their relative imports. They prove Playwright-only helpers that E2E
journeys and page objects use (`touchGestures.ts` and the observation
helpers), so their 11 cases belong with the only Playwright runner. Follow
the E2E Given/When/Then step style only where a case already reads as a
journey. Their assertions do not change.

Proof: scratch-break `scrollByTouch`'s call recording in
`dashboard/test-support/touchGestures.ts`. The moved
`touch-reading-observation` case fails, then passes once the break is
reverted. Then run:

```sh
npm run --silent lint -- --authored && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:e2e -- e2e/observation/control-reachability-observation.spec.ts \
  e2e/observation/observation-measurements.spec.ts \
  e2e/observation/touch-reading-observation.spec.ts
```

Expect 11 passed. Run the consumer trace with the three moved paths as terms.

Result: 11 passed (proof record `runnerStatus` and `strictStatus` passed); the
scratch break failed the touch case. The E2E strict reporter prints nothing on
success; `OPEN_DOUGH_E2E_PROOF_RECORD` gives the count. The consumer trace found
no other consumer; `ci.yml`'s E2E `e2e/observation/**` shard now selects them.

### 2. Prove the private stand-in and run teardown on Node Vitest

Type: Structure (enables slice 5)
Status: done
Estimate: 15 active minutes

Structure: convert `observation/private-http-stand-in-runner.spec.ts` (4
cases) and `observation/run-processes.spec.ts` (5 cases) in place to plain
Vitest. Each run-processes case takes its own 60 s timeout argument, as
Current decisions explain. Update their header comments.

Proof: scratch-remove the orphan sweep in
`test-support/support/runProcesses.ts` (`endRunProcesses`). The two
`a run's own teardown ends a process…` cases fail, then pass once the
sweep is restored. Then run:

```sh
npm run --silent lint -- --authored && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/observation/private-http-stand-in-runner.spec.ts \
  dashboard/backend-tests/observation/run-processes.spec.ts --workers=1
```

Expect 9 Node Vitest cases passed and no Playwright selection.

Result: 9 passed on `backend.vitest.config.mts` in 41.8 s; the sweep break
failed both teardown cases. The backend command refuses `-t`; a break proof
that removes the sweep leaves real `dough-run-processes-orphan` processes to
end by hand.

### 3. Keep the runner examples on the Vitest specimen

Type: Structure (enables slice 5)
Status: done
Estimate: 15 active minutes

Structure: convert `launches/agent-launch-options-rules.spec.ts` in place
to plain Vitest, which the backend entry of `groupRunnerExamples.ts`
names. Retarget
`intent/proof-record-entry.spec.ts` to the E2E quick case as Current
decisions describe, asserting the full case title, and update its header.

Proof: before the edit, `proof-record-entry` passes on the backend
specimen. After it, scratch-drop the proof-record reporter from
`e2e/playwright.config.ts`. Both entries fail on the missing record, then
pass once the reporter is restored. Then run:

```sh
npm run --silent lint -- --authored && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/launches/agent-launch-options-rules.spec.ts \
  dashboard/backend-tests/intent/proof-record-entry.spec.ts \
  dashboard/backend-tests/runtime/runner-ownership.spec.ts --workers=1
```

Expect 17 + 2 + 4 Node Vitest cases passed.

Result: 23 passed on project `node`; dropping the E2E proof-record reporter
failed both entries on the missing record. The full-title premise holds.

### 4. Account for every remaining legacy backend spec

Type: Structure (enables slice 5)
Status: done
Estimate: 15 active minutes

Structure: once all three suppliers are satisfied, fetch trunk and list the
backend specs without a Vitest import:

```sh
cd dashboard/backend-tests && grep -rL "from ['\"]vitest['\"]" --include='*.spec.ts' . | sort
```

Expect only `intent/landed-ci-server-lifetime.spec.ts`. The
2 December 2026 recount at `b37e9b947`, after all three suppliers were
satisfied, still listed exactly the seven specs this plan owns. Retire it with
`test-support/support/landedCiHistoryTest.ts` when no other consumer
remains, and fix the comment in `runtime/test-preparation-boundary.spec.ts`.
Convert any later arrival in place when the conversion fits this slice.
Otherwise stop and split it out to its own owner, as the seed's coverage
map does.

Proof: the listing above prints nothing. A search for
`landedCiHistoryTest` across `dashboard/`, `e2e/` and `Distribution/`
finds no import. `npx tsc --build dashboard/tsconfig.json` passes.

Result: at trunk `d2706a09c` the recount still listed only this plan's
seven specs. The listing prints nothing, the search finds only Distribution's
separate `landedCiHistoryTestData.mjs`, and typecheck passes. The
`dashboardTest.ts` header also stopped naming backend boundary specs.

### 5. Run Dashboard Backend Test on Node Vitest alone

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: the backend group has no Playwright config. The unfiltered or
filtered backend command → runs only Node Vitest, with its proof record
and times (examples 1 and 2). A selected spec without a Vitest import
fails the run by name (example 4).

Change: remove `config` from `backendGroup`. Delete
`dashboard/backend.playwright.config.ts`, its `tsconfig.node.json` entry,
and the Playwright branch and `FullConfig` type of
`backendGlobalSetup.ts`. Retire the `Dashboard Backend Test:` variant of
`run-processes.spec.ts`. Update `browserGroupConfigs.mjs` consumers and
the comments that name the deleted config: `testFiles.mjs`,
`runnerConfig.mjs`, `backend.vitest.config.mts`, `scripts/test-backend.mjs`,
`launchJourney.ts`, `serviceRunSetup.ts` and `runLifecycle.ts`.
In `Distribution/tests/support/`, drop the backend controlled Playwright
config from `local-test-suite-checkout.mjs`. Drop its runner entry from
`local-test-suite-focused-runners.test.mjs`, and make the fixtures'
default controlled config `controlled-e2e.config.mts`. Slice 6 restores
the backend admission proof on the group runner.

Proof: write a scratch backend spec that imports `pageTest.ts`, then run
the backend command on it. The command fails, naming it, and the scratch
is removed. Then:

```sh
npm run --silent lint -- --authored && npx tsc --build dashboard/tsconfig.json && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- --list && \
  caffeinate -s -i bash scripts/test.sh Distribution/tests/support/ci-browser-groups.test.mjs \
  Distribution/tests/support/local-test-suite.test.mjs \
  Distribution/tests/support/local-test-suite-focused-runners.test.mjs \
  Distribution/tests/support/browser-group-shards.test.mjs \
  Distribution/tests/support/dashboard-declared-shards.test.mjs \
  Distribution/tests/test-runner/dashboard-concurrent-runs.sh
```

The listing shows every backend spec under the Node project and none under
`chromium`. Then run the whole backend group once, as the local gate
describes.

Result: the scratch Playwright spec was refused by name. The listing put all
641 specs under `[node]`, and the Distribution selection passed. The whole
group selected 2300 cases on `node`: 2299 passed and the opt-in
`sessions-replay` case skipped, with strict status passed, in 503 s at load
7–10. `backend.vitest.config.mts` now includes every backend spec, so a
Playwright-fixture spec fails the run. `scripts/test.sh` is not executable,
so it runs through `bash`.

### 6. Keep the backend full-suite admission proof on the group runner

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: an unfiltered Dashboard Backend Test run, started beside another
repository full suite, holds repository admission. Its focused and listing
runs stay independent, and only its own split makes it focused. This is
the contract the removed controlled Playwright entry proved, now through
`runDashboardGroup`.

Change: give `local-test-suite-checkout.mjs` the backend group run in
place of the controlled config slice 5 dropped, as the premise row
observed. The runner layer copies the import closure of
`scripts/test-backend.mjs`; the controlled suites add a controlled
`dashboard/backend.vitest.config.mts` and a Vitest probe spec under
`dashboard/backend-tests/`. `fixture()` links `node_modules` once in the
directory holding both checkouts. Restore the backend entry of
`local-test-suite-focused-runners.test.mjs` on `node scripts/test-backend.mjs`:
the owner runs unfiltered, the focused run uses `-g needle`, and the listing
run's independence is its completion while admission is held, since the
Vitest run has no global setup to write `workers`.

Proof: scratch-remove `acquireLocalSuite` from
`scripts/dashboard-group-run.mjs`. The restored unfiltered case fails, then
passes once the call is restored.

```sh
caffeinate -s -i bash scripts/test.sh Distribution/tests/support/local-test-suite-focused-runners.test.mjs
```

Result: removing the call failed the backend unfiltered case. The focused
runners, `local-test-suite` and the other fixture consumers pass. The runner
layer copies `scripts/local-test-processes.mjs` (the premise's
`local-test-suite-processes.mjs`) and `retained-playwright.mjs`, which slice 7
drops from that list. The fixture helper `dashboard()` became `e2e()` beside
`backend()`. The focused-runners E2E case repeats much of
`local-test-suite.test.mjs`'s native Playwright case, which predates this story.

### 7. Remove the backend dual-runner glue and unused support

Type: Structure (completes the story's removal)
Status: done
Estimate: 15 active minutes

Structure: with no group naming a Playwright config, delete
`scripts/retained-playwright.mjs` and the Playwright branches of
`scripts/dashboard-group-run.mjs` (`playwright`, `nativeOptions` handling
and the direct-config hint). Remove the Playwright-only parts of
`groupVitest.mjs`, `groupOutputs.mjs` and `groupSelection.mjs`, and
backend request and server wrappers left with no caller. Find them with
the consumer trace (`--term retainedPlaywright --term playwright.run
--term "group.config"`) plus a search for unused `test-support` exports.
Keep everything E2E or the frontend still imports. Run the deliberate
failing specimen (example 3): a scratch backend case that fails. The
command exits non-zero, the proof record carries it as failed with its
error, and the scratch is removed.

Proof:

```sh
npm run --silent lint -- --authored && npx tsc --build dashboard/tsconfig.json && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- dashboard/backend-tests/runtime/ \
  dashboard/backend-tests/intent/proof-record-entry.spec.ts && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/intent/intent-ci-comparison-head.spec.ts
```

Also rerun the slice 5 Distribution selection.

Result: the failing specimen exited 1. Its record attempt carried `failed`
and, after G1, its `errors`. The runtime, proof-record and spec-times specs,
the frontend case and the Distribution selection passed. `combineGroupProof`
became `groupProof`, and `groupArguments` no longer returns `reporter`. No
backend wrapper lost its last caller: the unused `test-support` exports found
had none at the story base either. In `dashboard-concurrent-runs.sh`, two
concurrent preview starts in a `beforeAll` exceeded Vitest's 10 s hook timeout
at load 10. The preview now starts inside its case with a 60 s case timeout,
and three rounds passed. The whole group selected 2300 cases on `node`: 2299
passed and `sessions-replay` skipped, strict status passed, in 522 s at load
8–10.

## Proof ownership

| Promise | Owner |
| --- | --- |
| Example 1: full selection on Node Vitest with proof record and times | Slice 5 listing, and the local gate's whole backend run |
| Example 2: filtered and sharded runs | Slice 5 shard tests (`browser-group-shards`, `dashboard-declared-shards`), and slice 3's `runner-ownership` per-group settings |
| Example 3: failing specimen recorded with diagnostics | Slice 7 |
| Example 4: a Playwright-fixture backend spec fails the run | Slice 5 scratch refusal |
| Full-suite admission unchanged | Slice 6 |
| Every former legacy observation accounted for | Slices 1–4, with the suppliers' resolutions on the story's dependencies |

## Execution complete

Product advice: no change to priorities. Dashboard Backend Test now runs on
Node Vitest alone, so wrap-up retires the realized backend half of the North
Star topic "Plain Vitest for unit tests; Playwright only for E2E" (its glue
references `backend.playwright.config.ts` and `retained-playwright.mjs`).
Unused `dashboard/test-support` exports and the overlap between the
focused-runners E2E case and `local-test-suite.test.mjs`'s native Playwright
case predate this story. They are cleanup candidates for wrap-up to dispose
of, not corrections.

## Story obligations

### G1. A failed case's proof record carries no diagnostics
Reported: slice 7 — "the record schema has no field for error text, which was already the case before this slice."
Story clause: "The proof record carries it as failed with its diagnostics."
Disposition: proved by slice 7: the failing specimen's record attempt carried `status: "failed"` and `errors` ["AssertionError: expected 1 to be 2 …"]; `Distribution/tests/support/ci-browser-groups.test.mjs` "a failed Vitest case's attempt in the group proof record carries its failure messages" keeps it

## Plan concerns

Refinement was not needed: the slices each hold one proof loop and follow
the frontend retirement's shape. No concern remains.

## Local gate

Run each slice's focused check on a fully awake Mac on AC power under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)), with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES` and the
runners' strict reporters. Run the whole Dashboard Backend Test once after
slice 5 and once before landing, because this story changes the group's
shared runner path:

```sh
caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$PWD/backend-proof.json" \
  npm run --silent test:dashboard:backend
```

Record selected and passed counts, Chromium selections (expect zero), and
elapsed time with the load. Apply post-change refactoring before each
delivery. Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every local and CI failure. Hosted CI runs the full groups.
