# Admit Starts from composed kept state

**Identity:** SEED-413#prove-admit-drain-and-duplicate-gate

**Source:** [Admit Starts from composed kept state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate)

## Goal and scope

Developers changing launch admission get fast Node Vitest cases. These
cases show which kept attempts and records drive each Start answer. Today
they reach that state through a stubbed `HOME` and mounted configuration.

- Included: `agent-launch-{acceptance,acceptance-kept-first,cross-server-accept,follow-up-cross-server,open-session}`
  and `launch-attempt-admission-close` (backend paths under
  `dashboard/backend-tests/launches`, `.spec.ts` omitted). They compose
  their state with `makeMe.aLaunchMachine`, keep their assertions, and drop
  `vi.stubEnv("HOME")`, `mountProjectConfiguration` and the
  `node:fs/promises` rename mocks.
- Adapter cases stay on the real file. The cross-server lock recheck stays a
  forked process. Moving an unreadable file aside stays with
  `launch-attempt-retention` and `configuration/machine-json-{revision,reuse}`.
- Already published, not redone: `LaunchMachine` carries `keptStart`, notes,
  attachments and `accept` (`66960380`), and the builder loads notes lazily
  (`f6eef0b1`).
- Exclusions: reconciliation, verification, drain, the start service and
  the remaining Continue specs belong to
  [settle and drain](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#settle-and-drain-from-composed-state).
  The duplicate gate belongs to
  [hold the duplicate-start gate](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#hold-duplicate-start-gate).
  The `vi.spyOn(launchStart, "started")` spies in the two acceptance specs
  stay until that start service exists. Typed request admission and runner
  removal are out of scope.
- Assumption: the launch E2E journeys keep observing the real process, so
  this plan changes no E2E spec.

## Current decisions

- Apply the North Star topics [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Seams are production arguments that default to `machineLaunch`, not
  test-support wrappers. Data comes from the installed
  [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) selection. Grow
  `LaunchMachineBuilder`
  ([launchMachineBuilder.mjs](../../../Distribution/tests/support/launchMachineBuilder.mjs))
  instead of adding helper modules. Follow-up input reuses the typed shape
  other follow-up specs already pass, for example `storyFollowUpInput.ts`.
- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps attempts and records on the machine. The file layout, locking and
  retention in `launchAttemptStore.ts` stay the same. Only the component that
  reads them changes. Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare the same selection, the setup removed, and elapsed time.
- The composed store runs keeps one at a time, as the file lock does. A held
  keep is an ordinary promise that the case resolves. A refused keep throws.
  Two owners that stand in for two servers share one composed machine.
- The builder composes `keptStart` (default: none) and the attachment folder
  (a temporary folder passed as an argument). The probe below found
  `keptStart` reading `HOME` 39 times. Without the `HOME` stub, it would
  read the developer's own store.
- Keep the default test timeout. Each slice estimate is within 15 active
  minutes. Read only the files the slice names. The predecessor's combined
  admit slice spent two passes on reading and wrote nothing.

## Decisive premises

Observed in this preparation workspace at `ad611206d` on 30 November 2026.
Host: macOS on AC, Node 24.21.0, `node scripts/setup-native.mjs npm`, load
average 8–11. Each command ran under
`caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '<selection>' --workers=1`.
Scratch edits were reverted. `git status` afterwards showed only planning
files.

| Premise | Observation | Result |
| --- | --- | --- |
| The six specs and the adapter specs pass today | The six admit specs, plus `launch-attempt-retention` and `configuration/machine-json-{revision,reuse}` | 9 files, 30 tests, 5.25 s. The six alone ran 6 files, 20 tests in 5.37 s, the baseline for the final comparison. |
| The specs discriminate the kept-before-dispatch rule | Scratch: `admitAttempt` ran its locked check against `keptAttempts()` without calling `keepAttemptIf` | 8 cases failed: `agent-launch-acceptance` (all 3), `launch-attempt-admission-close`, `agent-launch-cross-server-accept` (all 3) and `agent-launch-follow-up-cross-server`. `agent-launch-acceptance-kept-first` and `agent-launch-open-session` passed. Kept-first's subject is the reporting and outcome writes, not the first keep. |
| Mounted configuration is reached only through the checkout | Scratch: `configuredProjects` appended a caller stack to a job-temporary log | Every call went through `executionCheckout`, from `replacementWriterBlock` (`launchPreAcceptance.ts:80`, not yet on the machine), `preAcceptanceAnswer` (already `machine.checkout`) and `attemptRun`'s `startedRun` (`launchRun.ts:77`). The cross-server child called it once, directly. |
| What still reads `HOME` | Scratch: `machineDashboardDirectory` appended a caller stack | Module attempt-store calls from settlement's `note` and `attemptRun` (`launchAttemptStore.ts:93`), `owner.attempts()`, `keptStart` (39), record reads, `followUpContextInput` (notes file and `ProjectRefresh`), and spec-level `replaceAttempts`/`deleteRecord`/`replaceRecords` setup. Slice 1 threads the first two. Slices 2–5 compose the rest. |

## Ordered slices

### 1. List, run and settle accepted attempts on admission's machine

Type: Structure
Status: done
Estimate: within 15 active minutes.

Thread the existing `LaunchMachine`, defaulting to `machineLaunch`, through
four points:

- `LaunchAttemptOwner.attempts`. `acceptLaunchRequest` passes its machine.
- `replacementWriterBlock`'s checkout read.
- `OwnedAttempts.settle` → `settleAttempt` → `note`'s `keepAttempt`.
  `admitAttempt` passes its machine.
- An optional `machine` on `attemptRun`'s services, for its checkout read
  and reporting `keepAttempt`.

Leave reconciliation and verification on their module reads. No spec edits
and no builder changes. External behavior is unchanged. This enables slice 2.

Proof: `npm run typecheck:dashboard`. On the machine default, the six admit
specs, Continue's three specs, `agent-launch-{continuation-interrupted,uncertain-continuation,worker-handoff,change-wait}`,
`dashboard-update-drain`, `accepted-attempt-settlement` and
`retained-landing-after-expiry` pass unchanged. Record a consumer trace for
`attempts(`, `settle(`, `settleAttempt` and `attemptRun(`.

Delivered: typecheck passed. Focused run of 37 files (the named selection
plus 20 specs the trace showed calling `settleAttempt` or `attemptRun`):
104 passed. `sessions/agent-completion-binding.spec.ts:181` timed out at
5.4 s at load 37, and passed alone at 1.5 s at load 27. That is a
load-sensitive test defect outside this slice, to settle at wrap-up. The
boundary consumers (`agent-launch-boundary`, `settled-attempt-reconciliation`,
`feedback-maintenance-due-admission`,
`agent-launch-follow-up-{notes-delivery,continuation,attempt-identity}`,
`launch-attempt-retention`, `sessions/agent-launch-sessions-listing`):
29 passed. `settleAttempt` keeps its `machineLaunch` default because
specs call it directly. `AttemptRunServices.machine` has no production
caller until slice 2 supplies one. The refactor pass made no change.

### 2. Accept and settle one Start from a composed machine

Type: Behavior
Status: done
Estimate: within 15 active minutes.

Pre-condition: a composed machine with no kept attempt and no kept start,
and a checkout folder passed as an argument. Trigger: Start through
`owner.accept` with `attemptRun`. Result: the exact attempt is kept before
any effect and settled after acceptance returns. A keep that cannot be made
refuses with no dispatch. A refused receipt write stops the native launch,
and the owner still knows the publication.

Convert `agent-launch-acceptance`. The builder adds the checkout,
attachment folder and refused keeps. These replace the rename mock and the
attempt-file text comparison, which become a comparison of the composed
attempts. Keep the `launchStart.started` spy.

Proof: the spec passes with no `HOME` stub, mounted configuration or
`node:fs/promises` mock. In a scratch edit, skipping the keep in
`admitAttempt` still fails its first case. Revert it.

Delivered: the spec composes `checkingOut` and `attachingIn` and passes the
machine to `accept`, `attempts` and `attemptRun`. The builder gained
`attachingIn`, `refusingKeeps`, keeps that run one at a time, and no
`keptStart` by default. The HOME probe missed one read: `startedRun`'s
pending input. It now reads `machine.attempts.keptRecords` and passes
`machine.keptStart` as `readKeptStart` to the known-workspace check. Proof:
typecheck, the spec 3/3, and the 78 consumer-trace backend specs, 203 tests,
at load 11–15. Skipping the keep fails all three cases only after case 3
asserts the attempt kept before publication. Comparing empty lists had
hidden that check. The composed store has no per-project document, so case
1 no longer checks the per-project key. The adapter specs still cover it.

### 3. Hold admission's and settlement's keeps in the composed machine

Type: Behavior
Status: done
Estimate: within 15 active minutes.

Pre-condition: a composed machine whose next keep, or next keep carrying a
named field, is held. Trigger: Start, then close the owner during the held
first keep, or release held reporting and outcome keeps one at a time.
Result: closing keeps the exact attempt for recovery and runs nothing. The
running answer stays visible through reporting and outcome replacement.

Convert `launch-attempt-admission-close` and
`agent-launch-acceptance-kept-first`. The builder's held keep replaces both
rename mocks.

Proof: both specs pass with no `HOME` stub, mounted configuration or
`node:fs/promises` mock. In a scratch edit, removing the `owned.closed`
answer in `admitAttempt` fails `launch-attempt-admission-close`. Revert it.

Delivered: the builder's `holdingKeeps` holds the next keep, or the next
one carrying a named field, after its check and before the write. The HOME
probe missed the native record binding. `NativeSessionServices.machine`
(moved from `AttemptRunServices`) now carries `keepRecord`'s stores and
`removeLaunchedStart`, and `noteSharedCheckouts` takes its record read. An
import cycle keeps a second listing of the binding stores in
`launchRecordBinding.ts`. The refactor pass split the builder's attempt
file into `launchMachineAttemptFile.mjs` to stay under the file-size
limit. Proof: typecheck, both specs, 90 consumer files with 238 tests at
load 8–10, and the eight machine-building and `keepRecord` specs after the
refactor. Removing the `owned.closed` answer fails the close spec.
Follow-up for settle and drain: move the machine store out of
`launchLandingReporting.ts` into a standalone module. That gives it one
home and removes the second listing, once `launchRecording.ts` and
`launchVerification.ts` pass `machine.attempts`.

### 4. Refuse Starts from composed open and unreadable state

Type: Behavior
Status: done
Estimate: within 15 active minutes.

Pre-condition: a composed open launch record for the story, or unreadable
attempts or records. Trigger: Start through `acceptLaunchRequest` with a
typed follow-up input. Result: an open story refuses each story workflow
and keeps nothing. Unreadable attempts answer unreadable evidence and start
nothing. Unreadable records refuse a story start but still allow an ad hoc
start.

Convert `agent-launch-open-session`. The builder adds unreadable attempts.
Unreadable records reuse `withRecordDocument`. The spec's `replaceAttempts`,
`deleteRecord` and file reads become composed state and the composed
machine's observations. `judgeBranchCi` and `existingChanges` stay stubbed,
because they are not this decision.

Proof: the spec passes with no `HOME` stub or mounted configuration.
`launch-attempt-retention` and `configuration/machine-json-{revision,reuse}`
pass unchanged as the adapter proof for moving files aside.

Delivered: the builder's `withUnreadableAttempts` reads no attempts, and
the next keep starts a fresh list, as the file store does. The spec gains
an unreadable-attempts case. The HOME probe missed one more read:
`replacementWriterBlock` now reads the kept start and records from the
machine. Proof: typecheck; the spec and the adapter specs, 4 files with 23
tests; 121 consumer files with 322 tests at load 5–6. Scratch removal of
the open-story refusal fails 6 cases. Removing the unreadable-records
refusal fails its case, and so does removing the unreadable-attempts
answer. A builder that refused keeps while unreadable had hidden that last
gap. The composed machine writes no records, so the unchanged bad-records
file is now checked as records that stay unreadable. Only the E2E Cursor
stop spec covers the stop-unconfirmed block, and branch CI runs it.

### 5. Admit across two servers sharing one composed machine

Type: Behavior
Status: done
Estimate: within 15 active minutes.

Pre-condition: two owners share one composed machine. In the follow-up
case, the source record is gone while one owner's follow-up still runs.
Trigger: overlapping Starts. Result: one start per story is admitted, and
distinct stories each admit. The second follow-up answers `uncertain` and
starts nothing.

Convert `agent-launch-cross-server-accept`'s two admission cases and
`agent-launch-follow-up-cross-server` to in-process owners. Remove the
forked child entry that they no longer use, including
`followUpCrossServer.ts` if nothing else imports it. "Rechecks newly kept
attempts under the lock" stays the forked adapter case on the real file.
The child process needs a `HOME` stub for that file.

Proof: both specs pass. Only the adapter case keeps `HOME` and a forked
process. In a scratch edit, skipping `conflictWithAttempts` inside
`admitAttempt`'s locked keep fails "admits one start per story across
owners". Revert it.

Delivered: the two admission cases and the follow-up spec run two
in-process owners on one composed machine. The follow-up reads its session
through the production `keptSession(…, machine.attempts)`. The machine
needed no new seam. `followUpCrossServer.ts` is gone. The refactor pass
moved the forked adapter case into `launch-attempts-across-processes.spec.ts`,
the only file with a child process and a `HOME` stub. That kept
`cross-server-accept` under the file-size limit. A shared
`runUntilOwnerCloses.ts` replaces three copies of the fake run. Skipping
`conflictWithAttempts` fails "admits one start per story across owners"
and the adapter case.
Final comparison: the six specs ran 21 tests in 2.53 s at load about 6.5.
Six specs plus the split adapter file ran 7 files and 22 tests. That took
5.30 s at load about 11, against six files in 3.9–4.6 s at the same load.
The baseline is 20 tests in 5.37 s at load 8–11.

## Proof and local gate

| Promise | Owner |
| --- | --- |
| Admission, settlement, listing and `attemptRun` read one machine, defaulting to this machine | Slice 1 |
| Kept before effects, refused keep, refused receipt write | Slice 2 |
| Close during admission; visible running answer through held writes | Slice 3 |
| Open and unreadable state refusals | Slice 4 |
| One start per story across servers; follow-up `uncertain` | Slice 5 |
| The six specs run no slower than 20 tests in 5.37 s at `ad611206d` | Final comparison |

Each slice runs its focused proof through the composed command
`npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '<selection>' --workers=1`,
plus `npm run typecheck:dashboard` where the slice changes types. After
slice 5, the final comparison runs the six-spec selection
`'launches/(agent-launch-(acceptance|acceptance-kept-first|cross-server-accept|follow-up-cross-server|open-session)|launch-attempt-admission-close)\.spec\.ts$'`
and records the load. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure. This plan requires no full local suite. Hosted CI runs
the backend groups after publication.

## Plan review

Refinement was not needed. The slices hold one or two specs each, and each
names its own production threading or builder growth. This review found no
remaining slice-specific concern.

## Execution complete

Product advice: no change to backlog order. This story removes the stated
blocker for both siblings. Fold these into
[settle and drain](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#settle-and-drain-from-composed-state):

- The composed machine's `replaceRecords` should apply its change the way
  the file store does. Today the open-session record checks cannot fail.
- `LandingStores` and its machine default should move into a standalone
  module, removing the second listing in `launchRecordBinding.ts`.
- Decide whether a run takes its machine from its admission instead of a
  second service argument.

[Hold the duplicate-start gate](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#hold-duplicate-start-gate)
must say how a held start reaches the gate's kept-start read: compose
`keptStart`, or move `launchRun.ts`'s `startStore(…, homedir())` write onto
the machine. The `agent-completion-binding.spec.ts:181` load timeout needs
an owner at wrap-up.
