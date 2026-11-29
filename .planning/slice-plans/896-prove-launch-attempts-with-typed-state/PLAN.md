# Prove Dashboard launch attempts with typed machine state

**Identity:** SEED-413#prove-launch-attempts-with-typed-state

**Source:** [Prove Dashboard launch attempts with typed machine state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-attempts-with-typed-state)

## Goal and scope

Give developers fast Node Vitest cases for Continue. The cases compose the
kept attempts, records, and checkout that drive that decision instead of
reaching them through `HOME` and mounted configuration.

- Continuation reads those values from one `LaunchMachine`, defaulting to
  this machine's state, as `LandingStores`/`machineLandingStores` do in
  [launchLandingReporting.ts](../../../dashboard/server/launchLandingReporting.ts).
- `agent-launch-confirmed-continuation`, `agent-launch-open-session-continue`,
  and `agent-launch-own-record-continuation-race` compose that state with
  MakeMe and keep their assertions. They drop `vi.stubEnv("HOME")` and
  `mountProjectConfiguration`. The rename adapter keeps the real attempt file,
  rooted at a temporary folder.
- Admit, drain, the duplicate-start gate, and the two Continue specs that
  also call `accept` and `attemptRun` belong to
  [the successor](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate).
- Exclusions: the 11 other start-pipeline specs belong to
  [the sibling story](https://github.com/terryyin/open-dough/blob/5e1bf06771f1f812f047309dcfa2cd74bbf02caa/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline),
  which landed first: its start command argument is
  `AttemptRunServices.command` (`StartCall` in
  [startCommand.ts](../../../dashboard/server/startCommand.ts)), beneath this
  plan's start service. Request admission is `acceptLaunchRequest`.
  Runner removal belongs to [runner cutover](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner).
- Assumption: the launch E2E journeys and the deployment watcher keep
  observing the real process, so this plan changes no E2E spec.

## Current decisions

- Apply the North Star topics [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Store and start seams are production arguments with machine defaults, not
  test-support wrappers. Test data uses the installed
  [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) selection; extend
  `makeMe` builders (for example a kept launch attempt) rather than adding
  helper modules. `test-support/support/launchStore.ts` only loses callers.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  favors a direct domain model. [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps attempts and launch records on the machine. The typed store therefore
  only changes which component reads that state; the file layout,
  serialization, locking and retention in
  [launchAttemptStore.ts](../../../dashboard/server/launchAttemptStore.ts)
  stay as they are. Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare the same workload and selection, setup and support removed, and
  elapsed feedback time.
- PFE: the reusable precedent is the landing split's `LandingStores` type
  (`LaunchRecordStore` plus `withKeptAttempts` and `replaceAttempts`) and
  `machineLandingStores`. The attempt owner uses the same operations plus
  `keptAttempts`, `keepAttempt` and `keepAttemptIf`. Grow one attempt-store
  type that both the landing path and the owner use, and do not create a
  second store shape. The launch-machine argument composes that store with
  `LaunchRecordStore`, `keptStart`, the story-notes read, the attachment
  folder (already parameterized by `machineDashboardDirectory(home)`) and
  the checkout. Owner specs get an in-memory launch-machine value from a
  MakeMe builder, a data builder under the North Star, which keeps
  one-at-a-time write ordering. When two owners stand in for two servers,
  they share one value. Cases that write attachments pass a temporary folder
  as an argument, not as `HOME`.
- The start stand-in returns a `Started` value for the request's workflow.
  An ad hoc start is `kind: "session"`, with the project's default checkout
  as workspace and its published revision. A refinement start is an
  `established` preparation. Build both with MakeMe from the fixture's
  checkout. For a held start, the stand-in waits on an ordinary promise that
  the case resolves. The native fake stays the observer of dispatch count.
- Keep the default test timeout. Remove the 30 s waits and 60 s per-test
  timeouts that `02762fffb` added to `agent-launch-duplicate.spec.ts`.
  Return the Codex spec's 3 s poll to a wait on the start's arrival.

## Decisive premises

Observed in this preparation workspace at `a165c0575`, macOS on AC,
Node 24.21.0, locked `npm ci`, on 29 November 2026. The command form was
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <spec>`.
All scratch edits were reverted, and `git status` showed only planning files.

| Premise | Observation | Result |
| --- | --- | --- |
| The duplicate specs pass today under load | Both specs, unchanged, at load ≈20 | 13 of 13 passed. The gate kept after acceptance took 3.0 s for Codex (3 s poll) and 3.5 s for Claude. Ad hoc cases took 1.1–1.5 s each. |
| The real start dominates under load | Scratch `vi.mock` wrapper timing `started`, at load ≈34 | A real refinement start took 8.7 s, and its case 11.1 s within the 60 s override. |
| An instant start stand-in still reaches native dispatch and records | Scratch wrapper returning `{kind:"session"}` for ad hoc, with the default checkout, its HEAD as published revision and a `default-checkout` native checkout; refinement left real. Run at load ≈33 | 7 of 7 Claude cases passed. Ad hoc cases took 0.39–0.70 s each. Returning `{kind:"none"}` instead failed 5 of 7 (no native launch; `start-refused`), so the stand-in must be a session or established start. |
| The cases still discriminate the gate with the stand-in | Same stand-in plus scratch `return undefined` at the top of `alreadySubmitted` in [launchAttemptConflicts.ts](../../../dashboard/server/launchAttemptConflicts.ts) | 5 gate cases failed. The two cases that expect independent acceptance (native refusal retry, distinct instructions) passed, as they should. |
| Which ambient reads the owner-path cases reach | Scratch probe appending a caller trace on every `machineDashboardDirectory` and `configuredProjects` call, over the 16 owner-path specs (the 14 seed-named specs plus `dashboard-update-drain` and `settled-attempt-reconciliation`). All 45 cases passed | Callers by count: attempt store 248, launch record document 103 (including `readySessionHandoffs` 8 and `launchHistory` 3 beneath it), attachment claims from `LaunchAttemptOwner` 57, `startStore` 50 (`keptStart` in `launchPreAcceptance.ts`, `launchStart.ts` and `launchRun.ts`), `executionCheckout` → configuration 45, mounted configuration 36, `storyNotes` 16 (follow-up admission in `agent-launch-open-session`), and spec-level `machineDashboardPath` calls 38. A grep of owner imports alone had missed the start store, story notes and attachment folder. |
| A refinement stand-in keeps the changed-choices case's record and native observations | Ad hoc stand-in plus a refinement stand-in returning `established` with `startOf("refinement")`, a `preparation` naming the request's identity, the default checkout as workspace and `default-checkout` policy. Run at load ≈24 | The changed-choices case passed in 0.37 s, against 1.3 s with the real start at load ≈33 and 11.1 s at load ≈34. The start-less case failed (`preparation` present): it removes `preparation-assignment.mjs`, so the real `started` answers `none` in 0 ms. That case keeps the real start, because the start is its subject. The other five passed in 0.27–0.54 s. |

## Ordered slices

Backend paths below are relative to `dashboard/backend-tests/launches`, with
`.spec.ts` omitted.

### 1. Give continuation its kept attempts, records, and checkout

Type: Structure
Status: done
Estimate: within 15 active minutes.

Grow `LandingStores` so one attempt-store type serves landing and the owner:
add `keptAttempts`, `keepAttempt`, and `keepAttemptIf` beside
`withKeptAttempts` and `replaceAttempts`. Add `LaunchMachine` and
`machineLaunch` for the continuation path only: `attempts` (`LandingStores`),
`readableRecordsByProject`, `creationOf`, and `checkout`. Default each to
today's module function.

Thread that argument, defaulting to `machineLaunch`, through
`continueAttempt`, `LaunchAttemptOwner.continueAttempt`,
`preContinuationAnswer`, and the checkout, creation, and kept-record reads
`preAcceptanceAnswer` makes before it returns. Leave `replacementWriterBlock`
and `unconfirmedStart` on their current reads. Do not edit `launchStart.ts`.
Do not thread admit, settlement, reconciliation, verification, story notes,
attachments, or the start service. No MakeMe builder and no spec edits.
External behavior is unchanged. This enables slice 2.

Proof: `npm run typecheck:dashboard`. The five continuation specs pass
unchanged on the machine default, as do
`retained-landing-after-expiry`, `server/landingPinRecovery`, and
`server/landingRecordPersistence`.

Accepted at HEAD `890609829732116ed495431239944607ccbccd26` plus the
uncommitted product edits. Refactor found nothing to change, so this proof
was not rerun.

- Promise: continuation reads kept attempts, records, creation, and the
  checkout from `LaunchMachine`, default `machineLaunch`. `LandingStores`
  also has `keptAttempts`, `keepAttempt`, and `keepAttemptIf`. Callers that
  omit the argument still use this machine.
- Command: `npm run typecheck:dashboard`. Boundary: `tsc --build dashboard/tsconfig.json`. Setup: none. Result: exit 0. Record: `open-dough/evidence/typecheck-dashboard.log.run.json`.
- Command: `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '(agent-launch-(confirmed-continuation|continuation-interrupted|uncertain-continuation|open-session-continue|own-record-continuation-race)|retained-landing-after-expiry|landingPinRecovery|landingRecordPersistence)\.spec\.ts$' --workers=1`. Boundary: the five continuation specs and the three landing specs on the machine default. Setup: each spec's existing fixtures. Result: 8 files, 26 tests, exit 0, 27.37s. Record: `open-dough/evidence/backend-slice1.log.run.json`. The missing-checkout continuation answers `folder-not-found` through `machine.checkout`. The interrupted Codex continuation calls `preContinuationAnswer` once and recovers the saved record.
- Consumer trace: `open-dough/evidence/consumer-trace.txt`, terms `LaunchMachine` and `LandingStores`. The eight specs were run. Other default-store and default-machine callers were reused. Admit, settlement, and direct store callers were excluded because this slice does not thread them.

### 2. Give continuation's readmission the same machine

Type: Structure
Status: done
Estimate: within 15 active minutes.

`continueAttempt` calls `admitAttempt` when the locked read does not settle
an own launch (`launchAttemptContinuation.ts`). `admitAttempt` still calls
the module `keepAttemptIf` and `readableRecordsByProject`. Two answers in the
continuation specs are made there: a different workflow's open session
returns `session-open` from `conflicting`, and a record that arrives after
pre-acceptance is seen on admission's second locked read.

Thread `LaunchMachine` through `admitAttempt`, defaulting to `machineLaunch`.
Use `machine.attempts.keepAttemptIf` and `machine.readableRecordsByProject`.
Pass that machine from `LaunchAttemptOwner.continueAttempt`'s admit callback.
Leave `LaunchAttemptOwner.accept` on the default. Do not add `keptStart`,
notes, or attachments, and do not convert specs. External behavior is
unchanged. This enables slice 3.

Proof: `npm run typecheck:dashboard`. `agent-launch-confirmed-continuation`,
`agent-launch-open-session-continue`, and
`agent-launch-own-record-continuation-race` pass unchanged on the machine
default.

Accepted against HEAD `c37a3afae81e26e233c77eacc8fe24ee5707e072` plus the
uncommitted product edits. Refactor: none — the edit only routes
`admitAttempt`'s existing keep and record reads through `LaunchMachine`.

- Promise: `admitAttempt` reads attempts and records from `LaunchMachine`, default `machineLaunch`. Continue passes that machine. `accept` omits it.
- Command: `npm run typecheck:dashboard`. Boundary: `tsc --build dashboard/tsconfig.json`. Setup: none. Result: exit 0. Record: `open-dough/evidence/slice-2-typecheck.log.run.json`.
- Command: `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- 'launches/agent-launch-(confirmed-continuation|open-session-continue|own-record-continuation-race)\.spec\.ts$' --workers=1`. Boundary: the three specs on the machine default, including `session-open` and the record that arrives after pre-acceptance. Setup: each spec's existing fixtures. Result: 3 files, 13 tests, exit 0, 3.22s. Record: `open-dough/evidence/slice-2-backend.log.run.json`.
- Consumer trace: `open-dough/evidence/slice-2-consumer-trace.log`, term `admitAttempt`. The three specs were run. `accept` was excluded because it keeps the default.

### 3. Continue an interrupted attempt from composed kept state

Type: Behavior
Status: done
Estimate: within 15 active minutes.

Pre-condition: a kept attempt with a dead worker and a pending first input,
its launch record and checkout composed directly, including the readmission
slice 2 put on that machine. Trigger: Continue. Result: the same attempt ID
and exact request are dispatched, no new attempt is kept, and a missing
checkout refuses a fresh Start but still settles from the record.

Add the MakeMe launch-machine builder on the existing launch factory
(`Distribution/tests/support/launchMakeMe.mjs`, exposed through `makeMe`).
Convert `agent-launch-confirmed-continuation`,
`agent-launch-open-session-continue`, and
`agent-launch-own-record-continuation-race`. They do not call `owner.accept`
or `attemptRun`. `agent-launch-continuation-interrupted` and
`agent-launch-uncertain-continuation` do, so they belong to the successor.

The refused-replacement case in `agent-launch-confirmed-continuation`
(`vi.mock` of `rename`) observes the real file. Keep it as the one adapter
case, on the machine launch state rooted at a temporary folder passed as an
argument.

Proof: the three specs pass without `HOME` stubs or mounted configuration
except in the adapter case.

Accepted against HEAD `5357931667971722de649175cfbe368b35192591` plus the
uncommitted spec and factory edits. The clock paused at 16.3 active minutes
with those edits in the tree. Typecheck of the earlier shape had failed;
`mkdtempSync` was restored and the attempt document was indexed as
`Record<string, LaunchAttemptRecord[]>` before the pause. Those fixes were
then checked. Refactor: none — `LaunchMachineBuilder` is the MakeMe builder
this slice adds on the existing factory, and no product file changed.

- Promise: the three specs compose attempts, records, and checkout through `makeMe.aLaunchMachine` and keep their assertions, including the same attempt, no new attempt, and settlement from the record when the checkout is missing.
- Command: `npm run typecheck:dashboard`. Boundary: `tsc --build dashboard/tsconfig.json`. Setup: the working-tree edits. Result: exit 0.
- Command: `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- 'launches/agent-launch-(confirmed-continuation|open-session-continue|own-record-continuation-race)\.spec\.ts$' --workers=1`. Boundary: the three specs. Setup: `makeMe.aLaunchMachine`; the rename case uses `rootedAt` on a temporary folder. Result: 3 files, 13 tests, exit 0, 1.80s. Load before the run: 4.63, 7.66, 16.73.
- The three files contain no `vi.stubEnv("HOME")` and no `mountProjectConfiguration`.
- Consumer trace: `open-dough/evidence/slice-3-consumer-trace.log`. `aLaunchMachine` and `LaunchMachineBuilder` are used only by these three specs. They were run. Other listed files matched incidental terms (`PLAN.md`, `composed`, `HOME`) and do not call the builder.

## Execution complete

Product advice: No further product change on this story. Continue's three specs compose the kept attempt, its record, and its checkout. Admit, drain, and the duplicate gate stay the queued successor, first, until this story is on main. Intent coverage at `db87ca83` found that those three specs do not observe a dead-worker attempt with a pending first input. That journey stays on the successor's interrupted and uncertain specs. No separate correction.

## Successor

Slices 4–11 moved to
[Prove admit, drain, and the duplicate gate from typed machine state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate).
That story also takes `agent-launch-continuation-interrupted` and
`agent-launch-uncertain-continuation`, which still call `accept` and
`attemptRun`. Slice 4's admission seam is already published on this branch
and is not redone. This plan's outcome is slices 1–3.

## Proof and local gate

The proved outcome is the three Continue specs. They pass on
`makeMe.aLaunchMachine` with no `HOME` stub and no mounted configuration,
except the rename adapter rooted at a temporary folder. Record:
`open-dough/evidence/slice-3-consumer-trace.log` and the slice 3 commands
above. The drain, duplicate, and final-comparison rows moved with the
successor.

## Execution resume

- Identity: SEED-413#prove-launch-attempts-with-typed-state
- Publisher ID: dashboard-territory.local-open-dough
- Agent: Aino-chan
- Mode: story-branch
- Replanning: existing planning authority preserved (no `--replan` or `--no-replan`)
- Owned workspace: `/Users/terryyin/git/open-dough/.worktrees/prove-dashboard-launch-attempts-with-typed-machi`, branch `cursor/prove-dashboard-launch-attempts-with-typed-machi`, starting revision `263427b0d89227d6a3fbb1371cb2b087b9343bd8`. Created for this identity (`refs/worktree/dough/created-for/SEED-413#prove-launch-attempts-with-typed-state`). This session reuses that workspace.
- Integration checkout: `/Users/terryyin/git/open-dough` on local `main`. Not the publication target.
- Remote: `origin` (`terryyin/open-dough`). Trunk: `refs/heads/main`. Story-branch publication target: `refs/heads/cursor/prove-dashboard-launch-attempts-with-typed-machi`.
- Retained published revisions: claim `890609829732116ed495431239944607ccbccd26` on `origin` (`origin/main` and the execution branch; trunk claim `pendingCi: unobserved`). Slice 1 `c37a3afae81e26e233c77eacc8fe24ee5707e072`, slice 2 `5357931667971722de649175cfbe368b35192591`, slice 3 `2efd2b8146bbb577ef660fa8bda9a3f105784bcf`, the line-limit split `b26ec054eaca0abf4601f4bbd06899dba138a5f2`, slice 4 `66960380b7c94f45ee152e04e4ccb4375bf91405`, the MakeMe load repair `f6eef0b17915856872239a0ef747b79415dbc835`, the notes-module repair `717efb6b8f028b761ae587c2524803d5e1c71566`, the identity-closure repair `4305581430eb1d4474db3b30525b71d123409755`, and the lazy-load repair `bf136ea3a0345d762f7c0728b2533a59c496b984` accepted on `origin` `refs/heads/cursor/prove-dashboard-launch-attempts-with-typed-machi`. Suffix base `bf136ea3a0345d762f7c0728b2533a59c496b984`. No unpublished candidate. Observer `/tmp/dough-ci-501/watch-3pE5ce`, reused for the lazy-load repair.
- Checkout preparation: Node 24.21.0 matches `.node-version`. `node scripts/setup-native.mjs npm` added 218 packages. `npm run typecheck:dashboard` passed.
- CI: GitHub Actions workflow `ci.yml` (id 351271804, display name `CI`). `integratedStateCompletion` is `ci.yml` on `push`. Observer directory `/tmp/dough-ci-501/watch-gcYLru` on `terryyin/open-dough` branch `cursor/prove-dashboard-launch-attempts-with-typed-machi`, with `DOUGH_CI_WORKFLOW_NAME=CI`. The earlier observer `/tmp/dough-ci-501/watch-N2cYOv` expired after its budget.
- Slice 1 of the original plan overran. See Learnings. The product edits were reverted. The revised slice 1 below is the next slice.

Slice 1 proof, recorded before launch. Host: this Mac, darwin 25.6.0, 16 cores, on AC, Node 24.21.0, locked install in the owned workspace. At 08:29 local, load averages were 47.28, 45.76, 36.49. Other worktrees exist; their processes stay with their owners. Workload: one `typecheck:dashboard` and the slice 1 spec set at `--workers=1` under `caffeinate -s -i`. Typecheck already passed here in about 44 seconds. Decision: run that focused set once at one worker. Reconsider if a run has no terminal result after 20 minutes, or if it fails in a way that looks like resource starvation; do not immediately repeat an overloaded run.

## Learnings

The original slice 1 overran at 16.5 active minutes (`storyOverruns` 1). The
implementer reported 15.4 before the coordinator's pause. No proof command
started. No run record exists. Failed sizing assumption: one structure slice
could introduce the full launch-machine argument, the shared store type, and
the start service, across the owner and every named module, inside 15 active
minutes. At the limit only `LandingStores` and the pre-launch functions were
partly threaded. `dashboard/server/launchLandingReporting.ts` and
`dashboard/server/launchPreAcceptance.ts` were reverted. Nothing from that
attempt remains in product code.

The same assumption would have left admit, settlement, and the start service
as hidden preparation inside the later behavior slices, so those boundaries
moved into slices 3, 5, and 6. One `LaunchMachine` still covers every path.
Each structure slice wires only the path its next behavior composes.

Slice 1, after the split, finished in 11.7 active minutes. Spreads of
`machineLandingStores` pick up `keptAttempts`, `keepAttempt`, and
`keepAttemptIf` without landing-spec edits. `preAcceptanceAnswer` reads
pending input through `pendingInputRecord` over `readableRecordsByProject`;
an unreadable document is still no pending input. `launchStart.ts` stayed at
250 lines and was not on this path. Refactor: none — already clean.

Slice 2 overran at 16.4 active minutes with no product or spec edit
(`storyOverruns` 2). Failed assumption: the five continuation specs could be
converted together once Continue took `LaunchMachine`.
`agent-launch-uncertain-continuation` also calls `owner.accept`, and
`agent-launch-continuation-interrupted` also calls `owner.accept` and
`attemptRun`. Those still read the module stores, so a machine passed only
to Continue cannot keep their assertions.

Story boundary, reassessed before this slice change. Delivered value is
slice 1: Continue reads kept attempts, records, creation, and checkout from
one machine argument, published as `c37a3afae`. Remaining scope is the same
four examples: continuation, admission, drain, and the duplicate gate. The
goal, examples, and sibling order are unchanged. Continuing is warranted
because the story is still one model; this overrun splits a slice, not the
story. The two specs that also call admission and `attemptRun` are slice 8,
after those paths take the machine. The plan then had nine slices.

Slice 2 overran again at 19 active minutes with no product or spec edit
(`storyOverruns` 3). The implementer reported 16.8 before the coordinator's
pause. Failed assumption: the three Continue specs stay on `continueAttempt`
and pre-acceptance. They do not. When the locked read does not settle an own
launch, `continueAttempt` calls `admitAttempt`, and that function still reads
the module stores (`launchAttemptContinuation.ts`, `launchAttemptOwner.ts`).
A different workflow's open session and a record that arrives after
pre-acceptance are answered there. Evidence:
`open-dough/evidence/slice-2-report.md`.

Story boundary, reassessed again before this slice change. Delivered value
is still only slice 1. It is an internal seam: no example is proved on
composed state, so the story cannot close at that boundary. Remaining scope
is the same four examples. Goal, examples, and sibling order are unchanged.
Continuing is warranted because Continue and its readmission are one result
on one machine. The next slice only threads that fall-through. This split
takes the plan to ten slices, the cap for splitting the slice in progress.
No later change may add a slice.

Slice 2, after that split, finished in 5.7 active minutes. `admitAttempt`
takes `LaunchMachine` and uses `machine.attempts.keepAttemptIf` and
`machine.readableRecordsByProject`. The locked callback's attempt list is
named `kept`, so it does not hide the machine. Continue passes the machine.
`accept` still uses the default. The three continuation specs passed
unchanged. Refactor: none — already the existing machine.

Slice 3 overran at 16.3 active minutes (`storyOverruns` 4). Failed
assumption: the MakeMe builder and the three spec conversions both finish,
and prove, inside 15 minutes. At the pause the conversions were in the tree
and an earlier typecheck had exited 2. The two fixes named above were
already present. Checking them passed typecheck and the 13 tests, so the
edits stayed. The plan remains ten slices.

Formatting that commit wrapped `launchMakeMe.mjs` to 275 lines,
`agent-launch-confirmed-continuation.spec.ts` to 265, and
`agent-launch-own-record-continuation-race.spec.ts` to 258. The builder
moved to `launchMachineBuilder.mjs`. The eligible-record fixture moved to
`confirmedContinuationRecords.ts`. The race setup moved to
`continuationRaceFixture.ts`, and the rename mock's blocked-write cell stays
in the spec because `vi.mock` has to share it. After that split every file
is under 250 lines, typecheck passed, and the same 13 tests passed.

Slice 4 finished in 9.6 active minutes. `accept` reads kept attempts from
the machine and passes that machine into admission, attachments, and the
notes file. `unconfirmedStart` and `startWorkspace` live next to
pre-acceptance and are re-exported from `launchStart.ts`, which is 191
lines. `attempts()` still reads the module store. Refactor: none.

Slice 5 overran at 18.2 active minutes with no spec or product edit
(`storyOverruns` 5). The implementer reported 16.7 before the pause. No
proof command started. Failed assumption: the six admit specs can be read
and converted inside 15 minutes. The clock was spent reading. Nothing was
reverted because nothing was written. Evidence:
`open-dough/evidence/slice-5-report.md`.

The developer authorized one more slice past the ten-slice cap, for the
remaining admit spec after `attempts()` takes the machine. The decision was
"authorized". Slice 5 was narrowed to the five `accept` specs. Slice 6
threads `attempts()` and converts `agent-launch-acceptance.spec.ts`.

That narrowed slice 5 overran again at 16 active minutes with no spec or
product edit (`storyOverruns` 6). No proof command started. Failed
assumption: those five specs can be converted inside 15 minutes once the
files and the `accept` argument are named. The clock was spent reading
again. Nothing was written, so nothing was reverted.

The developer chose to split the story. This plan keeps Continue: slices 1–3.
Admit, drain, the duplicate gate, and the two Continue specs that also call
`accept` and `attemptRun` move to the successor. Slice 4's admission seam
stays published and is the successor's delivered start, not this outcome.

## Readiness

Slices 1–3 are done. The three Continue specs prove the kept attempt, its
record, and its checkout on a composed machine. This review adds no slice.

Distribution tests on `66960380` and `717efb6` failed in the evidence
identity. `launchMachineBuilder.mjs` is reached from MakeMe, and the identity
copy contains Distribution but not dashboard. A literal dashboard import makes
that closure miss `machineJsonStore.ts`. `storyNotes.ts` stays unloaded: it
reaches `ProjectInputProblem`'s parameter property, which Node's strip-only
loader rejects, and no spec reads notes from this builder. The builder loads
its other dashboard modules through template-literal URLs, which the closure
does not follow. A Distribution-only closure of `makeMe.mjs` exits 0 and lists
no dashboard path. `launchMakeMe.mjs` loads under strip-types (exit 0).
`ci-rebuild-configuration.test.mjs` passes, 2 tests. The three continuation
specs that construct `aLaunchMachine` pass: 3 files, 13 tests.
`launchMachineBuilder.mjs` is 204 lines. Refactor: none — the same builder
loads the same modules outside the identity closure. The landed sibling's
start command stays beneath this plan's start service; this repair does not
take that argument. `43055814` keeps those imports off the identity closure.
`bf136ea` loads the builder only when a spec asks for a launch machine, so
MakeMe's other consumers stay off the dashboard graph.
