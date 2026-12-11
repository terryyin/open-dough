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
- Slice 2 initial candidate proof (subsequently rejected by coverage): resumed after AC restored (14:26), verified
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

## Published CI case-time observation

Execution completion receipt: records-only `9bebf9bd85e20d11c8eb0f85cf1c398f490ad68d`
had no run; its implementation predecessor
`1412abb80fd8dedaf9c3d20ceedb0e4333f8f399` passed CI push run
[48730558603, attempt 1](https://github.com/terryyin/open-dough/actions/runs/48730558603).
Branch observer shutdown confirmed, no unread failure evidence. Compared the
embedded Playwright report from shard 3 of this run against successful
[48241987106, attempt 1](https://github.com/terryyin/open-dough/actions/runs/48241987106)
(`7e6b45ace`); both workflow selections use e2e/intent and e2e/runtime.
Case-duration sums (not shard wall time):

| Chain | Baseline | Published |
| --- | ---: | ---: |
| Failure cases | 9 / 39.088 s | 8 / 39.279 s |
| Update cases (unchanged) | 7 / 58.618 s | 7 / 60.248 s |

The removed case itself cost 5.674 s in the baseline; variability in
remaining cases offsets that cost in this single published comparison.
The unchanged update chain also took 1.630 s more. No aggregate saving is
demonstrated by these two runs, and no total wall-time reduction is claimed.
The old baseline had an additional unrelated watcher case (6 vs 5 in
production-watcher.spec.ts), so the four-spec count is not compared across
these two attempts; local matched discovery was 22 to 21.

## Intent Coverage finding and rejection decision

The selected independent scratch check at `9bebf9bd85e20d11c8eb0f85cf1c398f490ad68d`
confirmed a missing path. A fault that remembers a failed staging commit and
suppresses its next same-commit preparation (without moving the baseline)
survived the trimmed 4 BT and 8 E2E cases. The isolated historical retry
witness, after clearing B's build cause and observing two further successful
checks of main, failed preparations >=2 (actual 1). Restored runtime passed
the witness 3/3 and the maintained controls; full report
`/tmp/seed478-intent-coverage.0YkHoT/report.md`. The independent fault is
distinct from the plan's two caught wrong-baseline faults. The premise that
removing the original journey preserves its retry protection is false.
No actual product defect was observed. Published timing comparison above
also showed no aggregate case-time reduction.

Reopen slice 2 for the plan's conditional no-change outcome: restore the
two exact test/support files from the pre-slice revision
`81e437fde6263d12fe9b775d47ef125ec1074922`; retain the original retry
journey, wait semantics and all other coverage. Verify the restored existing
journey catches the same fault (its expected B replacement after clearing the
fault cannot occur), restore the production scratch bytes, replay the
original full focused control and confirm the original 22-case discovery.
No new optimization, wrapper, timeout, product change or follow-up scope.
The restoration candidate is byte-exact to both original source files and
does not change runtime production code. Baseline and final full focused
controls passed 4/4 BT and 9/9 E2E; the same independent scratch fault
failed only the restored original "after a failed build the same commit
is retried until it builds" case, awaiting B activation. Two preceding
cases passed, actual output showed one B preparation, transient build
failure, Keeping A and no B activation. Independent witness confirms
the wrong outcome even with two further polls; original runtime and all
files restored exactly. Discovery again lists 22 watcher cases. All
long proof on awake AC. Evidence open-dough/evidence in checkout Git
directory: slice-2-restoration-report.md,
s2-restoration-{baseline,fault,control,case-list}.log.run.json.
No fresh refactor edits: byte-exact restoration of the independently
reviewed paths, no new concept, caller, or behavior to refactor. Reassessment
settles G1 without a follow-up: both trial changes rejected, original
protection remains. Clock paused at 9.7 active minutes.

New execution-branch observer after prior confirmed shutdown: same
coordinator, mailbox /tmp/dough-ci-501/watch-yPpjZY, PID 57585,
session 30055, cell g2:49. Prior accepted tip
9bebf9bd85e20d11c8eb0f85cf1c398f490ad68d. Continue ordinary guarded
delivery and completion on the restored candidate.

## Story obligations

### G1. Same-commit build retry is no longer observed

Reported: slice 2 — "The examined maintained tests therefore omit the same-commit build-retry transition."

Story clause: "Developers waiting on the E2E Test group's runtime shard get the same production-watcher protection with less CI case time"

Disposition: proved by slice 2: restored historical retry case at e2e/runtime/production-watcher-failures.spec.ts:103, original full green controls and same retry-suppression fault rejected at its B replacement wait; independent witness confirms missing B preparation after fault clear.

## Execution complete

Product advice: No change to product priorities or product code. Both
planned optimizations were rejected on evidence, per their conditional
guards. The original watcher chains and all 22 cases are restored exactly.
The separate same-commit stage retry suppression fault escaped the trimmed
candidate and is caught by the restored maintained retry case. Do not
claim the estimated CI saving; the rejected candidate's published case-time
comparison did not show an aggregate reduction. No speculative alternative
optimization or weakening of coverage is authorized. Restored candidate
`a3a65b84cc2327b573df8b81ccc11a6f7f6b8ebe` is published; applicable CI
pending. The returned Intent Coverage finding is resolved by restoring
the original proof and verifying the same fault, not by queueing a future
repair. Deferred process review remains a wrap-up duty; no new independent
coverage probe is needed.

## Wrap-up disposition

Restored implementation `a3a65b84cc2327b573df8b81ccc11a6f7f6b8ebe` passed
[CI run 48734216822, attempt 1](https://github.com/terryyin/open-dough/actions/runs/48734216822).
Records-only `7dc1324d98874c8f3ead5f4c14c053bde8eb5702` inherited that
green run; execution observer shutdown confirmed, no unread failure.
Restored runtime-shard case sums: 9 failure cases / 41.001 s, 7 update
cases / 68.326 s (retained proof summary). Compared with the baseline
39.088 s and 58.618 s, both unchanged chains vary substantially between
runs. No measured saving or net code change.

Intent Coverage checked `9bebf9bd85e20d11c8eb0f85cf1c398f490ad68d`,
verdict **Confirmed missing test path**; original maintained retry
journey restored with the same independent fault caught on the restored
candidate, current applicability established by the named failure and
passing original controls. No outstanding proof gap or follow-up; no
coverage loss accepted for trunk. The full report and this disposition
will be retained in the Done record.

Deferred process review completed using the coordinator history and
worker reports. AC pause/resume was required by the plan and protected
valid proof; stopping the slower overlap pair avoided repeating an
already failed guard. The initial proof generalized a related baseline
invariant to a distinct omitted retry transition; the wrap-up probe
caught this before landing, costing a reopened increment and further
verification. Recorded the ODF-074 planning-premise occurrence in
DearDough.md (bounded 1000 physical lines, one already-accounted bare
pointer pruned with recoverable prior revision). No new skill changes
or product priorities recommended. No temporary global North Star topic
has been realized by this no-change execution; no still-live optimization
candidate or deferred story promise is identified.
