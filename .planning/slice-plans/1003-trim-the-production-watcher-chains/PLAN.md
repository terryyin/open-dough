# Trim the production watcher chains

**Identity:** SEED-478#trim-the-production-watcher-chains

**Source:** [Trim the production watcher chains](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#trim-the-production-watcher-chains)

## Goal and scope

Developers waiting on the E2E Test group's runtime shard get the same
production-watcher protection with less CI case time. In the update chain,
the native daemon and development start while the watcher's first
activation runs. The failures chain drops the retried-build journey, which
its remaining steps and a Dashboard Backend case already prove. The seed's
estimate is about 9 s; it is unmeasured in CI, so keep only savings that
survive the per-slice proof. Test-only changes, with no new support wrapper
or product change. Timeouts and shard layout stay the same. Excluded: the
other SEED-478 families, shared waits, the other failures-chain cases, and
two discovery candidates the seed retains with their evidence (browser
pages after watcher spawn; development started during the ended-preview
activation).

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate: run long macOS checks from a fully awake machine on
AC power under `caffeinate -s -i` (AGENTS.md); check `pmset -g batt` and
`uptime` before launch. Run focused proof only: the changes touch only the
runtime watcher specs and their support, and CI runs the complete groups
after publication.

## Architecture and PFE

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  slice 1 splits the existing `startWatcherNativeCodex` into preparing the
  home and a returned `start`. Slice 2 gives the existing `keptForRetry` an
  output offset, built on the existing `observeWatcherOutput`. Neither adds
  a helper.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  the overlap starts independent work earlier; no sleeps, fixed waits or
  widened deadlines.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the general "failed preparation never moves the baseline" rule stays with
  the Dashboard Backend policy case; Playwright keeps the real build chain.

## Evidence and decisive premises

All observations were made 2026-12-11 in this workspace (HEAD `46eef83e7`;
the seed was the only tracked edit), local macOS on AC power, Node v24.21.0,
`npm ci --offline`, load average 10–18 throughout. Every scratch edit was
reverted (`git status` shows only the seed). E2E commands ran as
`caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- …`;
BT as `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- …`
(with alternates set, one BT case failed in the control).

| Premise | Consuming operation and observed result |
| --- | --- |
| The four watcher specs replay green here. | E2E `--reporter=line --workers=4 runtime/production-watcher.spec.ts runtime/production-watcher-failures.spec.ts runtime/production-watcher-setup-lifetime.spec.ts runtime/production-watcher-updates.spec.ts`: 22 passed in 2.2 min (one `chromium-deployments` worker). |
| The daemon/development overlap keeps the update chain green and makes its first case faster. | Scratch: `startWatcherNativeCodex` returned `{env, start, close}` with the daemon start moved into `start`. In `productionUpdateJourney.ts` the native home was prepared in the parallel host step. After `beforeWatcher` and "Start the production watcher", `Promise.all` ran "Start development" and `native.start()`. `runtime/production-watcher-updates.spec.ts` passed 7/7 in seven consecutive runs. Four interleaved base/overlap pairs (JSON reporter, first case duration): 20.6/15.7, 14.8/8.2, 14.8/13.8, 22.4/15.3 s. No Cursor runner lock contention appeared. |
| The trimmed failures chain is green once retry-report waits are scoped. | Scratch: retry case deleted, `rm(faultCause(home, "build"))` before D's faults, the failed-preview title expecting WORKING A. Without scoping, "a failed preview start restores the working commit" failed at `toContain("TRANSIENT preview FAILURE")`, because `keptForRetry(A)` matched B's earlier "Keeping A" line. With `keptForRetry(watcher, commit, after = 0)` matching `output.slice(after)` via `observeWatcherOutput`, and that case passing `before = watcher.output().length` taken before `productionReplacement`, `runtime/production-watcher-failures.spec.ts` passed 8/8 three consecutive times. |
| A build-specific "not retried" fault has a discriminating survivor. | Scratch in `dashboard/server/productionUpdates.mjs` `prepare()`: a stage failure called `reportRetry` and then `updates.activated(selected)`. The trimmed chain failed at "a failed preview start restores the working commit" ("Watcher exited before the expected event", C's preview retried against a B baseline). BT `runtime/` stayed 117/117 green, so the E2E chain is that fault's survivor. |
| The general "failure counted as activated" fault has a BT survivor. | Scratch: `if (selected) updates.activated(selected)` before `reportRetry` in `prepare()`'s catch. BT `production-watcher-policy.spec.ts:77` failed (baseline deep-equal); 23 others passed. |
| A failed build's staged directory is no fault of the retry journey. | Scratch: `remove()` dropped from `stageDeployment`'s catch; BT `runtime/` stayed 117/117. `ownedCommitDirectory` uses `mkdtemp`, so a retry never collides with a leftover, and the deleted case inspects no directory. No proof is owed. |
| The two retained candidates save nothing here. | A cold local `chromium.launch()` + `newPage` took 389/160/171 ms. Development started alongside the ended-preview activation: three interleaved pairs 4.5/5.0, 4.5/6.1, 3.3/4.9 s (base/overlap), 9/9 green each. |
| `close` works when setup fails before the daemon starts. | The pinned Codex (`pinnedWatcherCodex()`, CLI 0.167.1) ran `app-server daemon stop` with a fresh `CODEX_HOME` and `XDG_RUNTIME_DIR` and no daemon: exit 0, `{"status":"notRunning",…}`. |
| Callers and stale references. | `startWatcherNativeCodex` has one caller (`productionUpdateJourney.ts:110`). `keptForRetry` is called only in `production-watcher-failures.spec.ts` (:93, :128, :155). Check for the removed title across the repository, including CI and runner configuration. |

## Method and savings

- Count the runtime watcher cases before and after (`--list`); 22 now, 21
  at the end.
- Per slice, apply the change, then run the focused proof three
  consecutive times. Slice 2 also runs its two scratch faults against the
  result and checks that the named survivors fail, then reverts the faults
  and runs the control. A slice whose proof does not hold leaves the chain
  as it was. Revert every scratch edit before any commit.
- Slice 1 keeps its change only when interleaved base/overlap pairs (at
  least three, same command and load) show the first update case faster in
  each pair. Record the pairs and the load.
- Before changing tests apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  and [page objects](../../../.agents/skills/dough-page-objects/SKILL.md)
  as `.planning/open-dough.json` selects them for these sources. Keep
  changed source files within 250 lines. The lint prefix below is literal
  in any delegated proof.
- Wrap-up compares published runtime-shard case times with run
  48241987106; it claims no total wall-time saving.

## Execution context and accepted proof

Story Branch Mode, checkout `/Users/terryyin/git/open-dough/.worktrees/trim-the-production-watcher-chains`,
branch `codex/trim-the-production-watcher-chains`, origin/main target.
Publisher `dashboard-territory.local-open-dough`, Maki-chan; starting revision
`78be31ff537fbc69e0ca1cda9d58f683ec45929c`. Take and initial branch publication
`debe169686c859b6c4367b5dfba0df9c6646c2b0`. Checkout-bound
`npm ci --offline` and authored lint passed with Node 24.21.0.
GitHub Actions `terryyin/open-dough`, workflow `ci.yml` (CI, 351271804),
push to the execution branch. Codex observer coordinator
`seed478-trim-watcher-b5451be7`, mailbox `/tmp/dough-ci-501/watch-gr4qGk`,
PID 47183, session 36186, yielded cell g21:8.

- Slice 1: **evidenced no-change**. Baseline count: 22 tests in four watcher
  specs. Both full update-chain runs (baseline and overlap) passed 7/7, with
  no flaky cases. Same authored-lint-prefixed proof, JSON reporter, AC power.
  First comparable pair: baseline 15.658 s (1/5/15-minute load before
  20.46/16.41/14.62, after 17.33/16.05/14.58); overlap 20.456 s
  (before 14.70/15.47/14.43, after 21.60/17.72/15.46). The slowdown
  invalidates the every-pair timing guard; no affirmative evidence justified
  discarding it. Stop rather than select faster pairs. Restored both support
  files byte-for-byte, so all original lifecycle and workflow observations
  stand. No retained savings or code change; no test failure. No further
  overlap runs required to reject the candidate. Evidence (checkout Git
  directory `open-dough/evidence`): `slice-1-report.md`, `s1-base-1.log.run.json`,
  `s1-overlap-1.log.run.json`, `s1-case-list-before-line.log.run.json`.
  Refactor skipped: no code diff.

- Slice 1 records-only increment accepted on the execution branch at
  `81e437fde6263d12fe9b775d47ef125ec1074922`; its delivery reused the
  observer. Claim and branch remain owned.
- Slice 2 accepted proof: resumed after AC restored (14:26), verified
  the same candidate and unchanged production bytes. Previous observer
  stopped with no unread events; new execution-branch observer, same
  coordinator, mailbox `/tmp/dough-ci-501/watch-w1zTsF`, PID 33583,
  session 20966, cell g2:3.
  All three plan-focused composed runs passed 4/4 BT and 8/8 E2E on AC,
  plus the restored green control. Scoped retry waits for B, C and origin
  to their respective offsets, kept A through C failure, removed B's
  build cause before D. Scratch build-only wrong-baseline fault failed
  C restoration: logs showed B was restored instead of A; BT general
  wrong-baseline fault failed policy's baseline deep equality. Both
  scratch changes restored byte-for-byte. Final discovery 21 cases in
  four specs, exactly one fewer than baseline 22. No runtime product
  changes or stale active selector. Independent refactor found C's
  exact-URL assertion could still use B's old report; all three exact
  URL assertions now inspect the fresh matched retry report. Three new
  lint-prefixed E2E runs passed 8/8; unchanged BT/discriminator and
  discovery observations remain applicable (build fault fails before
  C's changed assertion, B's recorded report passes it).
  Files 217/237 lines. Active slice time 6.6 minutes.
  Retained proof in checkout Git directory `open-dough/evidence`:
  `slice-2-report.md`, `slice-2-refactor-report.md`,
  `s2-green-{1,2,3}.log.run.json`, `s2-build-fault.log.run.json`,
  `s2-general-fault.log.run.json`, `s2-restored-control.log.run.json`,
  `s2-case-list-after.log.run.json`, `s2-refactor-green-{1,2,3}.log.run.json`.
  Pause history in `slice-2-paused-power.md` (power gate respected).
  Full CI and comparison with run 48241987106 remain wrap-up duties.


## Ordered slices

The two slices are independent; each leaves its chain intact when its guard
fails.

### 1. The update chain's native daemon and development start during the watcher's first activation

Type: Structure
Status: done

In `dashboard/test-support/support/watcherNativeCodex.ts`,
`startWatcherNativeCodex` keeps preparing the private home, `bin` link and
plugin-free config, and its cleanup on failure. It returns
`{ env, start, close }`, where `start()` runs `daemon("start")` and the
existing PID check. Update the file's comments to match. `close` still
stops the daemon and removes the home, including after a setup failure
before `start`. In
`productionUpdateJourney.ts`, rename the parallel host step to "Prepare the
isolated native home" and carry `native` beside `env`. After
`beforeWatcher` and "Start the production watcher", run the steps "Start
development" (still `resources.acquire`d) and "Start the isolated native
daemon" together. Keep their results and the returned `developmentUrl`.
Same case count; the first update case gains about 1–7 s locally.

Proof: `npm run --silent lint -- --authored && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- runtime/production-watcher-updates.spec.ts`

### 2. The failures chain drops the retried-build journey and scopes its retry-report waits

Type: Structure
Status: done

Give `keptForRetry` in `dashboard/test-support/support/productionWatcher.ts`
an optional `after` output offset, matching through `observeWatcherOutput`
on `output.slice(after)`. In `production-watcher-failures.spec.ts`, delete
"after a failed build the same commit is retried until it builds". "A
failed preview start restores the working commit" takes
`before = watcher.output().length` ahead of `productionReplacement` and
passes it to `keptForRetry`, and its reloaded title expects WORKING A.
Remove the build fault cause just before D's preview causes are written.
Drop imports that lose their last user. Update the header comment and any
comment naming the removed case. Then run the two scratch faults from the
premise table. The build-only fault must fail the trimmed chain, and the
general one must fail `production-watcher-policy.spec.ts`. Revert both and
run the control. One case removed, about 5.7 s in CI.

Proof: `npm run --silent lint -- --authored && env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- runtime/production-watcher-policy.spec.ts runtime/production-update-selection.spec.ts && caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- runtime/production-watcher-failures.spec.ts`

## Planning review

Slice-plan refinement was not needed: there are two independent, small
proof loops, each in one chain with at most one support change, and every
receiver, fault and control is observed above. No remaining slice-specific
concern.

## Execution complete

Product advice: No change to product priorities. The startup-overlap
optimization did not survive its timing guard. The failure-chain trim
and fresh retry-report observations passed the planned proof and independent
refactor checks; no runtime product behavior changed. Do not infer overall
CI wall-time savings. Implementation revision
`1412abb80fd8dedaf9c3d20ceedb0e4333f8f399` is published on the execution
branch with applicable CI pending. Wrap-up's selected Intent Coverage
check owns one targeted probe of the removed build-retry journey's surviving
protection, followed by the deferred process review and runtime-shard timing
comparison. No new product or architecture decision is warranted by the
accepted implementation evidence.
