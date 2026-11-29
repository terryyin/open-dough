# Prove Dashboard launch attempts with typed machine state

**Identity:** SEED-413#prove-launch-attempts-with-typed-state

**Source:** [Prove Dashboard launch attempts with typed machine state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-attempts-with-typed-state)

## Goal and scope

Give developers fast Node Vitest cases for launch recovery, drain and the
duplicate-start gate. The cases compose the machine state that drives each
decision instead of reaching it through `HOME` and mounted configuration.

- `LaunchAttemptOwner` and its admission, continuation, settlement,
  reconciliation and verification modules, plus the pre-launch checks, take
  the machine state they read as one typed launch-machine argument. That
  argument holds the kept attempts, the launch records, the kept starts,
  story notes, the attachment folder and the project's checkout. The default
  is this machine's state, as `LandingStores`/`machineLandingStores` do in
  [launchLandingReporting.ts](../../../dashboard/server/launchLandingReporting.ts).
  The decisive premises list each of those reads.
- The launch-owner specs listed under each slice compose typed attempts,
  records and checkouts with MakeMe and keep their assertions. Each spec drops
  its `vi.stubEnv("HOME")`, `mountProjectConfiguration` and owner teardown
  wherever the decision is the subject. A spec that observes the real machine
  file keeps it, as one focused adapter case.
- The duplicate-gate cases run with a start stand-in in place of the real
  `execution-start.mjs` pipeline. That stand-in is a typed start service on
  `AttemptRunServices` in [launchRun.ts](../../../dashboard/server/launchRun.ts),
  defaulting to `started` in [launchStart.ts](../../../dashboard/server/launchStart.ts).
- Exclusions: the 11 other start-pipeline specs belong to
  [the sibling story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline),
  which reuses this plan's start service. Request admission belongs to
  [typed launch requests](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#admit-launch-requests-as-typed-values).
  Runner removal belongs to [runner cutover](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner).
- Assumption: the launch E2E journeys and the deployment watcher keep
  observing the real process, Git, native and drain boundaries, so this
  plan changes no E2E spec.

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

Proof: `npm run typecheck:dashboard`. The five continuation specs named in
slice 2 pass unchanged on the machine default, as do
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

### 2. Continue an interrupted attempt from composed kept state

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

Pre-condition: a kept attempt with a dead worker and a pending first input,
its launch record and checkout composed directly. Trigger: Continue. Result:
the same attempt ID and exact request (effort included) are dispatched, no
new attempt is kept, and a missing checkout refuses a fresh Start but still
settles from the record.

Add the MakeMe launch-machine builder and convert
`agent-launch-{confirmed-continuation,continuation-interrupted,uncertain-continuation,open-session-continue,own-record-continuation-race}`.
The refused-replacement case in `agent-launch-confirmed-continuation`
(`vi.mock` of `rename`) observes the real file. Keep it as the one adapter
case, on the machine launch state rooted at a temporary folder passed as an
argument.

Proof: the five specs pass without `HOME` stubs or mounted configuration
except in the adapter case. Dropping effort from the retry dispatch fails the
two-request assertion (plan 857's discrimination).

### 3. Give admission its attempts, notes, attachments, and kept start

Type: Structure
Status: planned
Estimate: within 15 active minutes.

Extend the same `LaunchMachine` with `keptStart`, `storyNotes`, and
`attachmentFolder`. `attachmentFolder` is a getter that calls
`machineDashboardDirectory()` on each read, so a later `HOME` stub still
applies. The follow-up notes file is
`path.join(attachmentFolder, "story-notes.json")` when that folder is the
machine dashboard directory.

Thread the argument through `LaunchAttemptOwner.accept`, `admitAttempt`, the
attachment calls those make, and the follow-up notes read. Pass the machine's
`keptStart` into `unconfirmedStart` and `startWorkspace`. `launchStart.ts` is
250 lines and must not exceed 250. If a parameter does not fit, move those
two functions next to their pre-launch caller and re-export them from
`launchStart.ts`. Their callers are `launchPreAcceptance.ts` and
`dashboard/backend-tests/launches/ad-hoc-existing-changes-start.spec.ts`.
Do not convert the admit specs and do not add the start service. External
behavior is unchanged. This enables slice 4.

Proof: `npm run typecheck:dashboard`. The six admit specs named in slice 4
pass unchanged on the machine default, as do `launch-attempt-retention` and
`configuration/machine-json-{revision,reuse}`, and
`ad-hoc-existing-changes-start` if `unconfirmedStart` moves.

### 4. Admit Starts from composed kept state

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

Pre-condition: composed kept attempts, held by this owner or another, and
records. Trigger: Start. Result: a live or kept conflict answers without
writing, an accepted request is kept before dispatch, and an unreadable
kept-attempt state answers `unreadableEvidence` and starts nothing.

Convert `agent-launch-{acceptance,acceptance-kept-first,cross-server-accept,follow-up-cross-server,open-session}`
and `launch-attempt-admission-close`. Two owners share one store instance
across "servers". The unreadable-file cases in `agent-launch-open-session`
compose unreadable state. Their move-aside behavior stays owned by
`launch-attempt-retention` and `configuration/machine-json-{revision,reuse}`.
Run those unchanged as adapter proof.

Proof: the six specs and the adapter specs pass. A scratch removal of the
kept-first write ordering in `admitAttempt` fails
`agent-launch-acceptance-kept-first`. Revert it before commit.

### 5. Give the attempt run a replaceable start

Type: Structure
Status: planned
Estimate: within 15 active minutes.

Add a start service to `AttemptRunServices` in `launchRun.ts` and an optional
`AgentLaunches` constructor argument. Both default to the `started` export
from `launchStart.ts`, invoked at call time so an existing
`vi.spyOn(launchStart, "started")` still observes the default. Omitted
constructor calls stay `new AgentLaunches(doneMarks)`. Do not rewrite specs.
External behavior is unchanged. This enables slices 7 and 8.

Proof: `npm run typecheck:dashboard`. `agent-launch-change-wait` and
`agent-launch-worker-handoff` pass unchanged, spies included.

### 6. Give settlement and drain the same machine

Type: Structure
Status: planned
Estimate: within 15 active minutes.

Thread the existing `LaunchMachine` through `launchAttemptSettlement.ts`,
`launchAttemptReconciliation.ts`, `launchAttemptVerification.ts`, and the
owner methods that reach them, including the outcome write drain waits
on (`keepAttempt` / `ownedAttempts.settle`). Do not convert specs and do not change
the start service. External behavior is unchanged. This enables slice 7.

Proof: `npm run typecheck:dashboard`. The five specs named in slice 7 pass
unchanged on the machine default.

### 7. Drain and settle accepted attempts from composed state

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

Pre-condition: an accepted attempt whose outcome write is held in the
composed store. Trigger: drain, then a Start and a Continue. Result: both are
refused, and drain resolves only after the outcome is durably kept. Change
waits and worker handoff answer from the same state.

Convert `accepted-attempt-settlement`, `agent-launch-{change-wait,worker-handoff}`,
`dashboard-update-drain` and `settled-attempt-reconciliation`. A held store
write is an ordinary promise in the in-memory store. It replaces the drain
spec's `heldWrites` hook and the worker-handoff spec's `node:fs/promises`
mock on the attempt file. `agent-launch-change-wait` and `agent-launch-worker-handoff` pass the start
service instead of `vi.spyOn(launchStart, "started")`.

Proof: the five specs pass. Resolving drain before the held write fails the
drain case in a scratch edit. Revert it.

### 8. Hold the duplicate-start gate with a start stand-in

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

Pre-condition: a Claude or Codex story or ad hoc start held at its start
service. Trigger: a second identical start, or one with changed choices.
Result: the duplicate `uncertain`/`unconfirmed` answer, no second native
launch, and, after release, one `launched` outcome and one launch record.

Pass a held start service through `AgentLaunches`. Convert
`agent-launch-duplicate` and `agent-launch-codex-duplicate`. Remove the
30 s/60 s overrides. Wait on the stand-in's arrival instead of a native poll
wherever the start is the hold point. Keep the native hold in the cases about
the gate during native work.

In the start-less cases, the stand-in delegates to the real `started`. Their missing
`preparation-assignment.mjs` makes it answer `none` with no process, and that
answer is what they assert.

Proof: both specs pass at a local load average of 20 or more with the
default timeout. Disabling `alreadySubmitted` fails the gate cases (observed
in premises). Record the arrival-to-settle times.

## Proof and local gate

From the checkout root, use fresh absolute proof paths and one worker. Run
long checks on an awake macOS machine on AC under `caffeinate -s -i`, per
[AGENTS.md](../../../AGENTS.md). Run focused receiving specs per slice, and
`npm run typecheck:dashboard` for typed changes. Before removing callers of
`test-support/support/launchStore.ts` or changing the store signatures,
trace consumers with the [consumer-trace procedure](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace).
Apply the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff.

Final comparison: run plan 857's selection (23 Node cases, 8.71 s wall at
`7af0fb4a6`, load 11.29→7.72) at the final revision. Add the receivers of
slices 2, 4, 7, and 8 and report both. A speed claim needs a matched pair without
overlap: either rerun 857's selection at its revision, or compare relatively
under the same load. The selection must keep its case count, and no
observation may be lost.

```sh
proof=$(mktemp -d)
baseline='launches/(agent-launch-(change-wait|confirmed-continuation|continuation-interrupted|uncertain-continuation|worker-handoff|cross-server-accept)|dashboard-update-drain|settled-attempt-reconciliation|launch-attempt-(admission-close|worker))\.spec\.ts$'
receivers='launches/(agent-launch-(acceptance(-kept-first)?|follow-up-cross-server|open-session(-continue)?|own-record-continuation-race|(codex-)?duplicate)|accepted-attempt-settlement|launch-attempt-retention)\.spec\.ts$'
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof/baseline.json" /usr/bin/time -p npm run test:dashboard:backend -- "$baseline" --workers=1
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof/receivers.json" /usr/bin/time -p npm run test:dashboard:backend -- "$receivers" --workers=1
```

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| Retry uses retained identity and request | 2 | continuation specs; effort-drop discrimination |
| Drain refuses and waits for the durable outcome | 7 | `dashboard-update-drain`, `accepted-attempt-settlement` |
| Unreadable state starts nothing; real file moved aside | 4 | `agent-launch-open-session`; `launch-attempt-retention`, machine-json specs |
| Duplicate start answers duplicate, one native launch | 8 | both duplicate specs; gate-off discrimination |
| Duplicate specs pass near load 20 at default timeout; selection no slower | 8, final | load-recorded runs; final comparison |
| No stubbed `HOME`/mounted configuration in decision cases; no new test-support wrapper | 2, 4, 7 | `grep` of converted specs; `git diff --stat dashboard/test-support` shows only removals |

## Execution resume

- Identity: SEED-413#prove-launch-attempts-with-typed-state
- Publisher ID: dashboard-territory.local-open-dough
- Agent: Aino-chan
- Mode: story-branch
- Replanning: existing planning authority preserved (no `--replan` or `--no-replan`)
- Owned workspace: `/Users/terryyin/git/open-dough/.worktrees/prove-dashboard-launch-attempts-with-typed-machi`, branch `cursor/prove-dashboard-launch-attempts-with-typed-machi`, starting revision `263427b0d89227d6a3fbb1371cb2b087b9343bd8`. Created for this identity (`refs/worktree/dough/created-for/SEED-413#prove-launch-attempts-with-typed-state`). This session reuses that workspace.
- Integration checkout: `/Users/terryyin/git/open-dough` on local `main`. Not the publication target.
- Remote: `origin` (`terryyin/open-dough`). Trunk: `refs/heads/main`. Story-branch publication target: `refs/heads/cursor/prove-dashboard-launch-attempts-with-typed-machi`.
- Retained published revision: `890609829732116ed495431239944607ccbccd26`, accepted on `origin` (present on `origin/main` and the execution branch). No unpublished candidate. The trunk claim is `pendingCi: unobserved`; this observer does not cover it.
- Checkout preparation: Node 24.21.0 matches `.node-version`. `node scripts/setup-native.mjs npm` added 218 packages. `npm run typecheck:dashboard` passed.
- CI: GitHub Actions workflow `ci.yml` (id 351271804, display name `CI`). `integratedStateCompletion` is `ci.yml` on `push`. Observer directory `/tmp/dough-ci-501/watch-N2cYOv` on `terryyin/open-dough` branch `cursor/prove-dashboard-launch-attempts-with-typed-machi`, with `DOUGH_CI_WORKFLOW_NAME=CI`.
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

## Readiness

The four Behavior slices follow the seed's key examples, each with one proof
loop. Structure slices 1, 3, 5, and 6 each wire only the path the next
behavior needs. The cumulative design is one launch-machine argument over one
attempt-store type, plus one start service. Every decisive premise row records
the consuming spec run. This review identified no remaining slice-specific
concern.
