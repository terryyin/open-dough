# Run Distribution tests without Playwright or Chromium

**Identity:** SEED-464#run-distribution-tests-without-playwright-or-chromium
**Source:** [Story](../../seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-without-playwright-or-chromium)

## Execution context

Sola-chan continues the Dashboard admission for publisher
`dashboard-territory.local-open-dough` in Story Branch Mode, in the linked
worktree `.worktrees/run-distribution-tests-without-playwright-or-chr` on
`codex/run-distribution-tests-without-playwright-or-chr`.
The starting revision is `5dd3565a6b5c9029c8c8469167375d635bc5ab47`.
The accepted Take is `1a919a618b2d2ac08f223ac2af020c50998d4f2b` on
`origin/main` and the execution branch. GitHub Actions `ci.yml` observes pushes
to the remote execution branch under coordinator `codex-sola-3d54375e`.

## Goal and scope

Make the ordinary `npm test` path work for both Distribution roots without
Playwright packages, a Playwright command, or Chromium available to any
check. Move the representative launch-command evaluation to
`e2e/distribution/` and retain the native sandbox observations. Keep the
E2E runner's own admission integration in its existing runner-check command.
The shared npm lockfile, paid native evaluation, pinned evaluation inputs,
Git-heavy case optimization, and CI job consolidation are outside this change.

## Current decisions

- Use the existing [E2E entry](../../../e2e/README.md), the
  [E2E runner checks](../../../dashboard/runner.vitest.config.mts), and the
  [Distribution job selector](../../../scripts/test-jobs.sh). Reuse the
  launch-command case's materializer, observer, sandbox and reference patch.
  That case proves the historical evaluator can witness a product regression
  and its repair. Replaying a different dashboard revision would change the
  behavior under assessment. Keep its explicit native invocation available.
- Follow [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Test runner choices directly over argv, split settings, and the real selection
  functions. The actual Playwright config-to-admission contract belongs to the
  E2E runner checks. Launch-command browser outcomes use the E2E folder.
  No new wrappers in shared test support.
- Apply [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  to the unit and E2E boundary and [ADR 0005, Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  to keep deterministic evaluation evidence available apart from native-host acceptance.
- Apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) and the
  [page-object convention](../../../.agents/skills/dough-page-objects/SKILL.md)
  using [Intent source selection](../../open-dough.json). The historical
  browser child already operates the pinned UI through its own specs and page
  objects. The outer E2E case drives the evaluator and reads its results.

## Baseline and decisive premises

Observations here used revision `6472294ce` in this preparation worktree on
2026-12-04, with Node 24.21.0, Homebrew Bash 5 and the pinned npm dependencies.

| Premise | Consuming operation and observed result |
| --- | --- |
| The ordinary Distribution run covers both test roots; its selectors also own hosted membership. | `OPEN_DOUGH_TEST_DIR=Distribution/tests bash scripts/test-jobs.sh` produced 650 labels (572 ordinary checks, 77 evaluation checks, one self-installation check). The same command with `OPEN_DOUGH_TEST_SPLIT=1/3`, `2/3`, and `3/3` produced 262, 269, and 119 labels. Share 2 selected the runner checks and seven launch-command checks. Share 3 selected the container and native setup checks. |
| The runner admission integration invokes Playwright without launching Chromium. | `PLAYWRIGHT_BROWSERS_PATH=<empty-dir> npm test -- Distribution/tests/support/local-test-suite.test.mjs Distribution/tests/support/local-test-suite-focused-runners.test.mjs Distribution/tests/ci/ci-container-workflow.sh Distribution/tests/native-harness/native-setup.sh` exited 0. The runner cases executed the real Playwright CLI and held a second Distribution run until the full owner released it. Focused, listing, worker override and CI worker observations already exist in those cases. |
| The pinned observer really distinguishes the starting fault from missing infrastructure. | `caffeinate -s -i npm test -- Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests.sh` exited 0. Its executed report asserted backend 28/0 and E2E 0/4 with the specific five-argument diagnostic. The check also observed clean and edited source states and participant isolation. |
| The historical checks reach the actual macOS sandbox. | `OPEN_DOUGH_TEST_JOBS=1 caffeinate -s -i npm test -- Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests-environment*.sh` reported all four named checks passed. The starting backend and E2E checks observed 28/0 and 0/4. The protective checks observed 28/0 and 4/0. These are separate from the unsandboxed witness. |
| The standard E2E CLI consumes its ordinary config, including generated cases. | `node node_modules/playwright/cli.js test --config e2e/playwright.config.ts --list --reporter=line` listed 797 cases in 439 files and exited 0. The new folder will be verified through the ordinary npm command and the configured share in slices 3 and 7. |
| Browser setup has browser consumers besides Distribution. | The focused run above passed both workflow guards. The native setup guard consumes browser-cache recovery settings, and the container workflow check consumes the browser-group roster. Slice 5 preserves the container browser mode. Slice 6 preserves the hosted contracts before slice 7 changes Distribution's hosted setup. |

## Execution gates

Every failure follows the [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
As required in [AGENTS.md](../../../AGENTS.md), a delegated focused proof
command begins with `npm run --silent lint -- --authored &&` before its runner.
Apply the [test boundary and file-size checks](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md)
and the normal execution refactor and formatting gates. Keep the default test
timeout except where an observed need justifies an individual case override.

**Local gate.** Use an awake Mac on AC power (`pmset -g batt`) and
`caffeinate -s -i` for long local checks. Before starting, check recent load
and concurrent runs. Reserve the full package-absence run for slice 7, where
child processes across both roots are the effect under test. Sequence it
apart from nested browser qualification and retain literal commands,
selection, terminal outcomes, and relevant reports in the plan.

## Ordered slices

### 1. Keep runner admission verifiable without Playwright in Distribution

Type: Behavior
Status: done
Behavior: With Playwright unavailable, Distribution verifies its own
admission, focus, split, concurrency and release rules. The real Playwright
runner integration remains available via `npm run test:e2e:runner`.

Use the existing Node boundary `fullGroupSuite(argv, env, splitVariable)`
for typed arguments and environment choices (unfiltered, focused, listing,
own split and other split). Keep representative real Git worktree and Node
runner admission cases for lease and process lifecycle. Move the genuine
Playwright config-to-admission coverage into the existing E2E runner-check
suite. Consolidate the two overlapping real checks only after the retained
case demonstrates a competing Distribution run waits and resumes, focused
and listing runs stay independent, and explicit and CI workers are observed.
Keep the Vitest backend runner and its distinct evidence in Distribution.
Remove the Playwright fixture paths from the shared Distribution layers.

Proof: Run the affected `local-test-suite*.test.mjs` checks and the
`suiteRunnerLayer` consumers (deadline continuation and Distribution CI
proof) with the Playwright CLI and packages absent. Run the relocated case
via `npm run test:e2e:runner` and show the actual child config uses admission
and releases it. Check both directories' selectors for the old and new names.

The focused absence profile used an isolated source snapshot with the locked
install minus `@playwright/test`, `playwright`, `playwright-core`, and
`playwright-bdd`. The profile checked module resolution, executable lookup,
and the empty browser cache before running the following command on AC power
with Homebrew Bash 5. All five files and 17 Node cases passed.

```sh
caffeinate -s -i npm test -- Distribution/tests/support/local-test-suite.test.mjs Distribution/tests/support/local-test-suite-focused-runners.test.mjs Distribution/tests/support/local-test-suite-lifecycle.test.mjs Distribution/tests/support/test-runner-deadline-continuation.test.mjs Distribution/tests/ci/distribution-ci-proof.test.mjs
```

The local suite cases observe scheduler slots, focus and split choices, live
Git ownership and successor entry across linked worktrees, and the real
Vitest backend admission. The deadline continuation and Distribution CI
proof verify the same portable runner layer through the deadline and report
paths. The unsplit selector and shares 2/3 and 3/3 list the five retained
files. `node node_modules/vitest/vitest.mjs list --config dashboard/runner.vitest.config.mts --filesOnly`
lists `local-suite-admission.spec.ts` through the E2E runner's own selector.
See `slice-1-distribution-absence.log.run.json` and
`slice-1-selection-decoded.log.run.json` in the checkout evidence directory.

`npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e:runner`
passed 12 tests across four files with Homebrew Bash 5 and the normal browser
cache. The relocated runner spec copies the real Playwright config and run
lifecycle into two linked worktrees with a controlled workload. It observes
the owner PID and Git admission ref, focused execution and listing, explicit
and CI worker counts, and the waiting Distribution run entering after real
teardown while the Playwright owner remains live. The focused spec passed
with an empty browser cache too. See
`slice-1-live-release-full-bounded.log.run.json` and
`slice-1-live-release-focused-esm.log.run.json`.

Main subsequently made Dashboard Backend Test unsharded. The story branch
keeps its real backend admission case and checks the merged group settings
directly. Only E2E's own split makes its run focused, and stale backend and
E2E split values leave the unsharded backend's default full run eligible.
The two local suite checks and the three CI group/selection checks passed
on the reconciled tree. See `trunk-reconciliation.log`.

The runner suite exposed a generated-feature cleanup race in
`proof-record-entry.spec.ts`. The two real config listings now run in sequence
and keep both attribution assertions. The real process chains took longer
than Vitest's five-second default, so only the admission and attribution cases
use individual 30-second and 20-second timeouts. Independent refactor review
found no refactor edits and identified the live-release proof above.

### 2. Evaluate fixture setup and source changes without a browser

Type: Structure
Status: done
Structure: Separate the case's pinned source/payload materialization and
change observation from acquisition and execution of its historical browser
specs, immediately enabling slice 3. Keep the native entry point's
materialization, proof, and teardown order. Preserve the participant-input
firewall and the existing assessor/probe tests.

Proof: With the pinned Git revision and payload as inputs and real Git as
collaborator, exercise the existing source observation for clean and edited
trees. Verify the final diff and that participant material omits controller
inputs. Run the named launch-command check before and after the seam,
including its existing observer output, and run the assessor/probe checks.
Keep the portable checks scheduled while the browser check moves in slice 3.

The new source check materializes the pinned Git parent with the real overlay
and installed payload. It compares representative bytes, checks participant
input isolation, and observes both the unchanged and edited final diffs. The
following command passed in a temporary checkout after verifying that all
four Playwright packages and the Playwright and Chromium commands were absent
and the browser cache was empty.

```sh
caffeinate -s -i npm test -- Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests-source.sh
```

The existing native materializer kept its setup order. The same observer
assertions passed before and after the extraction, with backend 28/0, E2E 0/4,
and the specific five-argument diagnostic in the historical report. The
assessor and probes also passed. Unsplit and share 2/3 discovery retained all
four checks. See `slice-2-portable-source-inputs.log.run.json`,
`slice-2-native-observer.log.run.json`, and `slice-2-selection.log.run.json`.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm test -- Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests.sh Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests-assessor.sh Distribution/evaluation/tests/native-guidance-checks/native-guidance-check-launch-command-tests-probes.sh
```

### 3. Report the launch-command browser proof under E2E

Type: Behavior
Status: done
Behavior: Given the pinned reference fixture, an ordinary E2E run reports the
launch-command evaluation under `e2e/distribution/`, observing the original
five-argument failure and the protective outcome.

Reuse the historical observer and protective fixture, keeping the locked
revision and its real backend, browser, and dashboard consumers. Put the
browser witness in the E2E folder and remove its scheduling from the old
unsandboxed Distribution check only after replacement proof. Retain the
portable assertions from slice 2 in the default Distribution selection.
Use the existing last E2E shard's unassigned-file selection unless measured
load requires choosing an explicit existing share. Keep native evaluation
and its reference qualification on their current entry points.

Proof: `npm run test:e2e -- distribution/` executes the replacement case
with terminal counts and captured reports. Observe starting backend 28/0
and E2E 0/4 with the specific diagnostic, then protective backend 28/0 and
E2E 4/0. Match the ordinary and configured shard listings to the new path.
Run the browser-free source/assessor/probe checks with Playwright unavailable.

The following command passed the new E2E case on the awake Mac with the normal
Chromium cache. The outer record confirms one selected case and a strict pass.
The attached historical JSON reports confirm backend 28/0 and browser 0/4 on
the starting state, the five-argument diagnostic in its executed failures,
and backend 28/0 and browser 4/0 after applying the protective reference to the
same workspace. All four reports have zero skips, flakes and global errors.
The case took 40.5 seconds, so its timeout is set individually.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- distribution/
```

The ordinary listing and `OPEN_DOUGH_E2E_SPLIT=6/6` select the same new case.
Distribution's unsplit and share 2/3 lists no longer contain the retired
unsandboxed check and retain the source, assessor, probes and four sandbox
checks. The source, assessor and probes passed in a checkout with no
Playwright packages, browser commands, or browser cache entries. The shallow
checkout transport fetched the exact pin from the case's durable Git source
with credential prompts disabled. See `slice-3-replacement-normalized.log.run.json`,
`slice-3-outer-proof-normalized.json`, `slice-3-historical-reports/`,
`slice-3-selectors.log.run.json` and `slice-3-portable.log.run.json`.

### 4. Carry forward the macOS sandbox proof

Type: Behavior
Status: done
Behavior: Given the macOS participant sandbox on an awake Mac, the E2E
browser evaluation exercises the actual protected environment and preserves
the starting and protective launch outcomes, including teardown.

Keep portable environment lifecycle and protection checks where they need
only the sandbox/fixture. Move the launches from the four
`native-guidance-check-launch-command-tests-environment*.sh` checks into
the E2E feature's macOS cases, reusing the existing wrapper and environment.
The portable E2E journey still runs on hosted Linux.

Proof: On the specified Mac, run the feature through
`caffeinate -s -i npm run test:e2e -- distribution/` and observe the short
temporary-root/signed process-tool environment, denied protected write,
expected browser and backend results, and teardown with no skip, flake
or global error in the historical reports. Run the surviving portable
checks without Playwright. Confirm default discovery reaches none of the
historical Playwright calls.

`npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- distribution/`
passed both cases on an awake Mac on AC. The macOS case exercised the native
sandbox with a short temporary alias, verified the non-setuid process tool's
signature, wrote inside the arm, and observed denial at a protected sibling.
The two starting groups exited 0 and 1, and both protective groups exited 0.
All eight historical reports match the starting 28/0 and 0/4 and protective
28/0 and 4/0 outcomes, with zero skips, flakes, and global errors. The sandbox
case confirmed removal of the temporary alias and process tool after teardown.
After separating the ordinary and macOS report steps, the same command again
strictly passed both cases. See `slice-4-refactor.log`,
`slice-4-refactor-proof.json`, and `slice-4-refactor-proof-historical-reports/`.

The browser-free environment check still observes failure rollback, successful
cleanup, protected write denial, original process-tool denial, and socket-path
length limits. It passed with the source, assessor, and probes in the package,
CLI, and browser absence profile. Both Distribution selectors retained those
four checks and excluded the retired launch files. Both E2E listings on macOS
selected two cases. The sandbox comparison registers on macOS, leaving the
ordinary comparison available in hosted Linux. See
`slice-4-portable.log.run.json` and `slice-4-selectors.log.run.json`.

### 5. Use a browser-free Distribution diagnostic image

Type: Behavior
Status: done
Behavior: The normal `scripts/ci-container.sh` mode runs the Distribution
entry on CI's platform without a Chromium bootstrap or browser cache.
`--browser-groups` still prepares the pinned browser and runs its roster.

Use the existing generated Docker recipe and append the browser provisioning
only for the browser-groups mode. Keep checkout and common-Git mounts,
package-volume isolation, Ubuntu font prerequisites, and local admission
semantics.

Proof: Run the existing container recipe, workflow and admission checks.
Observe the default build request lacks the browser layer, and browser mode
actually requests the locked Chromium and retains its roster. Where Docker
is used for the final absence test, run the Distribution image from slice 7.

The captured Docker build request for Distribution contains no Chromium
bootstrap or browser cache setting. Browser mode builds and runs a different
recipe with the Playwright version read independently from the lockfile and
`install --with-deps chromium`. The same checks retain the hosted fonts,
package volume, checkout and common Git mounts, and local host admission
behavior. The workflow check confirmed the browser command roster. All three
checks passed against the existing Docker substitute, with the actual build
and run arguments captured. No live Docker daemon was available on this Mac,
so slice 7 uses the isolated checkout for the complete run. See
`slice-5-diagnostic-fixed.log.run.json` and `slice-5-static-fixed.log.run.json`.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm test -- Distribution/tests/ci/ci-container.sh Distribution/tests/ci/ci-container-workflow.sh Distribution/tests/ci/ci-container-admission.test.mjs
```

### 6. Give Chromium setup and Distribution reporting their own CI steps

Type: Structure
Status: done
Structure: Shorten `.github/workflows/ci.yml` along its Chromium acquisition
and report-retention boundaries before slice 7. Share the cache request and
the fallback/locked install across the current Chromium callers. The
[runner's composite action schema](https://github.com/actions/runner/blob/main/src/Runner.Worker/action_yaml.json)
does not define a nested step timeout. Keep the one-minute timeout and
continue-on-error on the workflow step that invokes the cache request, then
pass its outcome to the shared fallback and install action. Keep installation
failure visible through the step used by browser suites.

Move Distribution's timing and proof-fragment uploads into their own local
action. The standalone backend job landed during execution and increased
`ci.yml` from 289 to 326 lines. Reuse the same report-retention boundary for
the duplicated frontend and backend report steps as needed to meet the
250-line policy on the reconciled checkout. Keep job ids, deadlines, artifact
names, proof producer inputs, failure gates and the standalone backend job.
Keep shard selector inputs in `ci.yml`.

Proof: Run the native workflow-cache, diagnostic-container workflow and
Distribution CI proof checks against the jobs/actions they consume.
Exercise the Chromium cache-failure fallback and check retained timing,
file and case proof paths. Use the existing workflow validation and
published artifacts to verify action wiring. Preserve all current browser
prerequisites in this slice.

On the reconciled checkout, `actionlint` 1.7.12 accepted both workflows.
The parsed comparison against `3448b9f29fa98701e42b090be7528da7df05ab6a`
confirmed equivalent job settings, deadlines, selection, browser acquisition,
failure gates, report paths, artifact names, and retention. The native setup
check replayed the actual cache-failure step and confirmed the warning and
clean runner browser path. The Distribution proof checks observed file and
case fragments and timing at the new action boundary. All 12 focused checks
passed. `ci.yml` is 250 lines and `browser-test-group.yml` is 194 lines. The
literal command and terminal outcomes are in `slice-6-final.log.run.json`.

The exact [hosted attempt](https://github.com/terryyin/open-dough/actions/runs/47278316744/attempts/1)
at `9f0ef155732e866e1bf95db46e67963eae76c580` passed. All three Distribution
shares completed the cache, install and report actions and uploaded timing and
both proof units. The timing artifacts contain 262, 266 and 119 rows. File
proof contains 262, 266 and 118 passing files, with the timing-only
self-installation check outside the declared Distribution entry. The case
fragments contain 1122, 913 and 183 passed cases. Both standalone dashboard
report actions passed. The Linux E2E shard 6 fragment includes one passing
case for `e2e/distribution/launch-command-evaluation.spec.ts`.

### 7. Run every Distribution share without Chromium

Type: Behavior
Status: done
Behavior: With no usable Playwright package, CLI or Chromium, the complete
Distribution run passes. Hosted Distribution shares no longer acquire or
cache Chromium and still publish file and case proof. The E2E producer
reports the browser journey.

Remove the Distribution job's Chromium-only action and references. Keep the
shared lockfile and Node prerequisites. Verify absence in an isolated
checkout outside any ancestor `node_modules`, or the browser-free
Distribution container. Use the locked Node dependencies, remove Playwright
packages and executables from that disposable install, and use an empty
browser cache. Verify module resolution (`@playwright/test`, `playwright`,
`playwright-core`, `playwright-bdd`), executable absence and the empty
browser location before the run. Inspect child commands and outcomes for any
implicit acquisitions. Keep native browser caches and the regular install
available for E2E.

The complete absence run exposed two browser controls still selected by
`Distribution/evaluation/tests/node-test-files`. Both open a real Chromium
browser through the same installed page-object fixtures used by explicit
native evaluation. Schedule those unchanged controls through ordinary
`e2e/distribution/`, then remove their default Distribution pattern. Keep
their explicit focused commands and browser-free fixture checks. Reuse the
existing E2E subprocess and report pattern. Verify the two controls in E2E
before retiring their old schedule and compare the new E2E and Distribution
selections, including the explicit controls.

The full run also reached an eager Playwright assertion import through the
real concurrent Dashboard Backend Test. Use the existing browser-free file
observation for the launch-wait control, retaining its bounded wait and the
actual backend concurrency check. Verify the absence regression and the E2E
readers of that launch-wait control before acceptance.

Proof: On the local gate above (or isolated Linux without Chromium for the
portable profile), run `npm test` with a complete outcomes report. Compare
all labels against unsplit discovery and the disjoint union of the three
current share listings. Account for moved or retired cases with their
replacement proof. Observe hosted Distribution passes with no browser
step or cache, plus an E2E proof fragment naming the new folder. Verify
the ordinary and selected E2E listings and preserve the existing Chromium
setup proof for browser consumers.

The ordinary `caffeinate -s -i npm test` run passed all 645 files and 2,220
Node cases in an isolated, freshly locked checkout. The profile checked all
four Playwright modules, browser command lookup, and the empty browser cache
before and after the run. Captured npm commands and the isolated cache logs
showed no browser acquisition. All 645 timing rows and file outcomes matched
unsplit discovery and the disjoint union of shares 262, 264 and 119, including
self-installation in share 3. See `slice-7-browser-free.log.run.json` and the
matching discovery, outcomes, cases, timing and absence artifacts.

Compared with the 650-file preparation baseline, four launch-command browser
launch files and the two page-object browser control labels moved out of
automatic Distribution discovery. The pinned source check is new in
Distribution, and the original environment check is still selected. The E2E
feature preserves ordinary and sandbox launch outcomes plus both page-object
controls. The explicit control paths still select as Node checks.

The exact [hosted attempt](https://github.com/terryyin/open-dough/actions/runs/47285731501/attempts/1)
at `d3d9fd54c925bf285b6c896405ee3ba65646e96e` passed. Job metadata shows no
Chromium cache or install step on any Distribution share. All three ran the
Distribution suite and report actions. They uploaded 262, 264 and 119 timing
rows and all three parts of both file and case proof. Dashboard Frontend and
all six E2E shards still ran Chromium setup. The Linux shard 6 fragment
names one passing launch-command comparison and two passing page-object
controls. The ordinary and shard 6 macOS listings both select the two
historical comparisons and two browser controls. Both controls passed through
their original explicit entry points and through E2E after refactoring.

## Outside-in proof ownership

| Story promise | Owning slices and result |
| --- | --- |
| Complete Distribution suite succeeds without Playwright or Chromium | 1–5 retire the real dependencies and retain focused checks. 7 observes every retained label and its outcome in the absence profile. |
| No Distribution Chromium setup in hosted CI or diagnostic container | 5 observes the generated default Docker recipe. 6 preserves browser consumers and reports. 7 observes all hosted Distribution shares and their fragments. |
| Representative evaluation discoverable and reported in E2E | 3 observes the ordinary E2E command and its report. 4 observes the macOS boundary. 7 observes hosted E2E selection and proof. |
| Deterministic details and native acceptance remain covered | 1 owns direct runner choices and one genuine admission journey. 2 and 3 own portable evaluation checks and the pinned observer. 4 owns the retained sandbox contract. |

Refinement pass was unnecessary after construction split the runnable
browser journey, the host-specific sandbox, and the CI acquisition boundary
into separate proof loops. No unresolved slice boundary or coverage concern
was identified.

## Story obligations

### G1. Attribute admission release to the live E2E owner

Reported: slice 1 — "The wait/resume contract is proven but attribution to actual child release is missing."
Story clause: "Keep one real E2E runner admission check with the E2E runner's own tests."
Disposition: proved by slice 1: `dashboard/runner-tests/observation/local-suite-admission.spec.ts` checks the original owner ref changed and the waiting run entered before allowing the owner to exit. The focused and full runner logs record this case passing.

### G2. Preserve page-object browser controls outside Distribution discovery

Reported: slice 7 — "Both fail because their temporary projects directly import the removed `@playwright/test`; these are real browser coverage."
Story clause: "Maintainers can run the whole Distribution suite locally and in CI without relying on Playwright or Chromium."
Disposition: proved by slice 7: `e2e/distribution/page-object-controls.spec.ts` passed both unchanged browser controls before their old schedule was retired. The new Distribution listing omits those two files, and `scripts/test-jobs.sh` still selects both by their explicit paths. See `slice-7-e2e-controls-and-launch-waits.log`.

### G3. Keep concurrent dashboard backend proof browser-free

Reported: slice 7 — "That support file imports runtime `expect` from `@playwright/test`; Vitest fails the suite import with ERR_MODULE_NOT_FOUND."
Story clause: "Maintainers can run the whole Distribution suite locally and in CI without relying on Playwright or Chromium."
Disposition: proved by slice 7: the real `dashboard-concurrent-runs.sh` passed in the Playwright-free clone with the file observation in `serverTimeControls.ts`. The affected E2E launch-wait cases also passed. See `slice-7-browser-free-concurrency-outcomes.tsv` and `slice-7-e2e-controls-and-launch-waits.log`.

## Execution complete

Product advice: Keep the current order for the related Distribution performance
stories. The browser-free suite and retained timing artifacts give the queued
CI consolidation its current starting point.
