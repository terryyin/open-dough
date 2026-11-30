# Settle and drain accepted attempts from composed state

**Identity:** SEED-413#settle-and-drain-from-composed-state

**Source:** [Settle and drain accepted attempts from composed state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#settle-and-drain-from-composed-state)

**Execution:** Story Branch Mode on `codex/settle-and-drain-accepted-attempts-from-composed` from the Dashboard-owned worktree of the same name. Kaoru-chan's published Take is `0b5de3db102b80d4c1ca8efb8e5049c4573d4335` on `origin/main` and the execution branch. Trunk claim CI is unobserved. Readiness changed since review.
**Setup:** Node 24.21.0, locked native npm setup, and Dashboard typecheck. GitHub Actions `ci.yml` observer on the execution branch: `kaoru-b0b7adfd`, `/tmp/dough-ci-501/watch-8IyMK7`, PID `32393`, session `68460`, cell `g125:13`.

## Goal and scope

Give developers direct, fast Node Vitest evidence for the life of an accepted
attempt. Compose reconciliation, change waiting, handoff, Continue and update
drain with `makeMe.aLaunchMachine`. Keep the forked
`accepted-attempt-settlement` test on the real file. It observes a second
process reading the replaced document before the writing process releases
the lock. The original seven files and their 12 cases remain the timing
selection. A focused positive verification case covers the new composed seam
separately. Admission, duplicate-start conversion and runner cutover have
their own stories.

## Current decisions

- Reuse `LaunchMachine` and its existing attempt and record operations
  (`LandingStores` in `launchLandingReporting.ts`). The
  [admission prerequisite](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate)
  owns machine-backed listing, settlement, reporting writes and serialized
  held keeps. Consume that seam throughout the lifetime. Use the same
  typed start argument as the [duplicate-start sibling](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#hold-duplicate-start-gate)
  if it lands first. The existing `StoryStartInputs.command` remains the
  lower-level command seam for tests of the installed start pipeline.
- The same machine supplies both precondition reads and committed evidence.
  The owner still knows live attempts until the keep finishes. Reconcile
  records a timestamp, verification settles the same attempt, and Continue
  readmits the exact kept request under lock. These operations own different
  state changes and share persistence, with no new state representation.
- Follow [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  by passing typed collaborators to production calls and growing the existing
  [MakeMe builder](../../../Distribution/tests/support/launchMachineBuilder.mjs).
  [MakeMe selection](../../../.agents/skills/dough-makeme/SKILL.md) applies to the
  changed backend tests. Follow [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  by running the focused cases in Node and retaining the existing native and
  browser journeys in E2E.
- Under [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  the default machine still owns attempts, records and retained starts.
  Preserve attempt-before-record lock order, failed-write answers, early
  completion binding, and reconciliation and verification refusals.
  Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  compare coverage, setup removed and time on the same selection.

## Decisive premises

Observed in this preparation worktree on 30 November 2026, Node 24.21.0,
macOS on AC, dependencies from `node scripts/setup-native.mjs npm`. Observations
used the one-worker command below without the authored lint prefix. Scratch edits
and the temporary verification case were removed.

| Premise | Consuming operation and result |
| --- | --- |
| Baseline and adapter proof | The original seven-spec selection below passed 12 cases in 9.30 s at `980e5bbab` (one-minute load 29.08), and in 8.74 s at `2401f78da` (load 11.97). The forked case read the outcome while the lock existed. Its first change answer still reported running. After release the next answer showed settlement and the lock was gone. |
| Reconcile must persist the note | At `2401f78da`, omitting `keepAttempt(reconciled)` in `reconcileAttempt` failed the retained timestamp assertion in `settled-attempt-reconciliation`. The other two cases passed. |
| Verify must persist its outcome | At `980e5bbab`, a scratch case called `owner.verify` on a settled uncertain Claude story attempt with a known publication and a typed verifier returning `launched`. It passed with the real keep. Omitting `keepAttempt(settled)` failed only the reread of the outcome. The default Codex fixture was ineligible because that host lacks the launched-session listing. The maintained Codex boundary case also passed on `2401f78da`, refusing without calling the host or changing evidence. |
| Continue uses the final locked request | At `2401f78da`, stripping effort before readmission passed because the locked reread replaced that input. Stripping effort from the continued run at `admitAttempt`'s `owned.own` call failed the two-request assertion. Omitting the pending record from `nativeSessionRun` failed the distinct interrupted case at the call-count assertion for `recover`. |
| Worker handoff and durable drain have discriminating waits | At `2401f78da`, dropping the server PID from `attemptWorkerRunning` failed the second owner's running observation in the post-exit handoff. Replacing the final `await change` with `void change` in `settleAttempt` failed drain's assertion that it was still pending during the outcome write. The restored seven specs and the Codex verification boundary passed all 13 cases. |
| Which default reads the composed paths must replace | At `2401f78da`, tracing `machineDashboardDirectory` and `configuredProjects` during the six conversions' current cases (11 passed) reached listing and settlement, `changedAttempt`'s fallback listing, reconcile reads and writes, the replacement-writer and attempt-run checkout, `pendingInputOf`, `keepRecord`'s locked binding and shared-checkout reread, recovery's `updateRecord`, and `removeLaunchedStart`. The real record-store adapter also reached ready-handoff bookkeeping. Reuse that adapter on the default machine and keep the composed callbacks on the composed evidence. |

## Ordered slices

### 1. Keep a reconciliation note from composed settlement evidence

Type: Behavior
Status: done
Estimate: 10 active minutes.

A kept completion already settles a story. Reconcile timestamps that
attempt once and refuses running, interrupted or uncertain attempts.
Give `LaunchAttemptOwner.reconcile` and `reconcileAttempt` the same
machine-backed attempt operations, defaulting to the delivered machine.
Convert the store-backed case in `settled-attempt-reconciliation` to the
owner with MakeMe. Keep the pure settlement and read-time cases.
Accepted proof: 10 backend cases passed across reconciliation, interrupted Continue, attempt attention and sessions history. Authored lint and typecheck passed. Removing the note write failed the composed timestamp reread. The restored default owner kept the note and answered repeats idempotently.

### 2. Keep an eligible verifier's result on the same attempt

Type: Behavior
Status: done
Estimate: 12 active minutes.

A settled uncertain Claude story attempt with known publication is rechecked.
The verifier receives that attempt once and its outcome is kept under the same
ID. Route both reads and the write of `verifyAttempt` through the attempt
operations from `LaunchAttemptOwner.verify`. Keep the second read and the
in-flight guard. Add the positive case in `launch-attempt-verification.spec.ts`
using the composed machine and a typed `LaunchVerifier`.
Accepted proof: 10 backend cases passed with authored lint and typecheck, including composed Claude verification, default Codex refusal with no host call, and real verification callback with early completion binding. Omitting the keep failed the composed store reread and the write was restored. Hosted Claude verification journeys remain.

### 3. Answer attempt waits from the owner's kept and live evidence

Type: Behavior
Status: done
Estimate: 10 active minutes.

An observer with a stale count gets the newer worker at once. A current
observer waits through the next publication or settlement. A worker from a
different live server waits to the bound. This server's own recorded worker
answers at once even before local ownership. Give `changedAttempt`'s fallback
the same machine as `owner.attempts` and convert `agent-launch-change-wait`.
Use typed `AttemptRun` notes, the existing clock control and a real child PID
for foreign liveness. Accepted proof: 53 backend cases passed with authored lint and typecheck. The three composed waits preserved counts and answers, and the forked reader saw the kept outcome while the writer still held its lock.

### 4. Continue a timed-out start with its exact kept effort

Type: Behavior
Status: done
Estimate: 10 active minutes.

A timed-out start still owns its original request. Continue retries it with
the exact effort, ID and acceptance time. Fresh Start refuses it, and a live
slow start refuses both operations until settlement.
Thread the machine through `continueKeptAttempt`, including its callback to
`preContinuationAnswer`. Convert `agent-launch-uncertain-continuation`
using the same machine for acceptance, listing, Continue and the kept
snapshot. Accepted proof: nine backend cases passed with authored lint and typecheck. Dropping effort from dispatch after the locked read failed the two-request assertion. The restored path kept the original effort, ID and acceptance time.

### 5. Put native record selection and binding on the attempt's store

Type: Structure
Status: done
Estimate: 15 active minutes.

The admission supplier already moved `launchRun` pending-input reads, the
final native record keep and spent-start removal onto the machine. Its
`keepRecord`/`bindRecord` callbacks preserve attempt-before-record lock order
and supply the shared-checkout reread. Pass those same operations through
`nativeSessionRun` to the initial `launchRecording` binding. Slice 6 moves the
other lifecycle writes before a native-run case supplies a composed machine.

Make the builder's record document apply the existing replacement callback
and answer both readers from the current document. Serialize the binding
callback through `withKeptAttempts` using the supplier's attempt queue.
Keep the builder's lazy dashboard imports outside the Distribution-only
identity import closure.
Proof: typecheck. Run interrupted, handoff and drain on the default machine,
`launch-record-store` and `launch-records-across-processes` for binding and
visibility, and the three previously converted Continue cases. A scratch
record write on a refused open-story Start must fail `expectNoAdmission`. Verify the
Distribution-only MakeMe import closure using the
[predecessor's identity proof](https://github.com/terryyin/open-dough/blob/db87ca83/.planning/slice-plans/896-prove-launch-attempts-with-typed-state/PLAN.md#readiness).
Accepted proof: 75 backend cases, typecheck and both Distribution-only closure roots passed. The scratch refused-record write failed six record rereads and was restored. A held binding observed the prior keep, blocked the later keep and exposed one committed record through both readers.

### 6. Recover a dead worker's conversation and confirm its saved input

Type: Behavior
Status: done
Estimate: 15 active minutes.

A dead worker left a conversation with pending first input. Continue
readmits the same attempt, recovers the saved conversation once, confirms
its original input in the kept record and settles the same attempt. A new
native launch never runs. Pass the store already carried by `launchRecording`
into the existing update, replacement and creation operations. Retain the
already delivered machine operation for spent-start removal.
`launchRecordStore.ts` is 247 lines. If the arguments take it over 250,
move native replacement and update together under their own production
module and retain the current exports. Convert `agent-launch-continuation-interrupted`.
Observe the refused requests, the retained record and attempt at recovery,
the confirmed record, and one idempotent reconciliation note.
Accepted proof: 82 backend cases passed with authored lint and typecheck, including the retained Chromium handoff and default creation and replacement paths. Omitting the pending record only at dispatch failed the one-recovery assertion. The restored run confirmed the same persisted conversation and kept the reconciliation timestamp once.

### 7. Protect worker handoff from a second owner

Type: Behavior
Status: done
Estimate: 12 active minutes.

Two owners share one machine. Before the workflow start notes its child
and after that child exits while the native-worker note is held, the second
owner sees a live owning server and refuses both Start and Continue. After the
hold releases, native dispatch runs once and settlement clears the worker.
Add or reuse `AttemptRunServices.start` typed as `typeof started`, with
`started` as its default. Convert `agent-launch-worker-handoff` to the
typed stand-in and the builder's held keep. Keep the child exit check.
Accepted proof: 77 backend cases passed with authored lint and typecheck. Removing the live server fallback failed the second owner's post-exit running assertion. The restored test observed both refusals, one dispatch and a cleared worker.

### 8. Wait through durable settlement when an update drains launches

Type: Behavior
Status: done
Estimate: 15 active minutes.

A Start is still keeping its admission while update drain starts. The
real `AgentLaunches` refuses another Start and Continue with 503, waits
for publication and native confirmation, and finishes after the outcome
is kept under the accepted ID. Exactly one record is kept. Give this
controller's launch methods the same machine and optional typed start service
with defaults. Convert `dashboard-update-drain` to the admission and final
outcome holds from the builder. Keep the existing native and reporting
stand-ins and observe committed evidence after each relevant cue.
`agentLaunches.ts` is 245 lines. If forwarding takes it over 250, move the
prepare/apply retry sequence to the existing `worktreeUpdateRetry.ts` module.
Admission around that sequence and the continuation callback stay with the
controller. Run `agent-launch-update-worktree-retry` for that branch.
Accepted proof: 43 focused cases passed with authored lint and typecheck. Making the final keep fire-and-forget failed while the outcome write was held. The restored test observed both 503s, the sole record and the accepted ID through durable settlement. The forked adapter still sees the outcome during the real file lock.

The paired one-worker macOS run passed the same 7 files and 12 cases from `0b5de3db1` and the composed candidate. One-minute load was 3.92 and 3.77 at launch. Runner time went from 5.03 s to 2.17 s, wall time from 6.08 s to 2.54 s, and summed case time from 418 ms to 347 ms. The optional TypeScript forwarding was then narrowed without changing dispatch. This single pair gives a local comparison. The six conversions shed HOME stubs, mounted configuration and rename mocks.

## Proof and local gate

Each slice owns the observations named in its proof. Use the
[consumer trace](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace)
to find affected default callers and indirect consumers. Run reached backend
readers before accepting the slice. Trace the changed observation/snapshot,
default file binding, and call sites for the start seam and drain. Hosted
E2E retains `agent-launch-second-server` for change observation,
`agent-launch-codex-recovery` for native recovery,
`agent-launch-claude-{verification,own-record-verification}` and
`agent-launch-codex-recheck` for Recheck, and `production-watcher-updates`
for replacement while Start drains. Apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
at every step.

Run typecheck for production contract changes. Each focused backend gate is:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '<selection>' --workers=1
```

The seven-file timing selection is
`launches/(accepted-attempt-settlement|dashboard-update-drain|settled-attempt-reconciliation|agent-launch-(change-wait|worker-handoff|continuation-interrupted|uncertain-continuation))\.spec\.ts$`.
Compare runner duration without lint against the baseline at similar load.
If host load differs materially, repeat the baseline and converted selection
under comparable conditions. Confirm the six converted files shed HOME stubs,
mounted configuration and rename mocks. Keep the default test timeout; for
long macOS checks use the awake AC-powered host under `caffeinate -s -i`.
Hosted CI provides broader coverage after publication.

## Plan review

Slice-plan refinement was unnecessary. Each behavior has one observable
completion, with the shared native record seam immediately before its first
composed consumer. This review found no remaining slice-specific concern.

## Execution complete

Product advice: No change. The same 12 cases passed with faster local feedback and directly observed kept records and attempts. The forked file adapter and hosted browser journeys still cover the process and integration boundaries. The duplicate-start and runner work retain their existing scope.
