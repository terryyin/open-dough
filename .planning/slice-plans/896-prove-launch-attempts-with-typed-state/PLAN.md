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
  [the sibling story](https://github.com/terryyin/open-dough/blob/5e1bf06771f1f812f047309dcfa2cd74bbf02caa/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline),
  which landed first: its start command argument is
  `AttemptRunServices.command` (`StartCall` in
  [startCommand.ts](../../../dashboard/server/startCommand.ts)), beneath this
  plan's start service. Request admission belongs to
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

### 1. Give the launch owner its machine state as one typed argument

Type: Structure
Status: planned
Estimate: 15–20 active minutes.

Introduce the launch-machine argument and its machine default (see Current
decisions) on `LaunchAttemptOwner`, `AgentLaunches` and the admission,
continuation, settlement, reconciliation, verification and pre-launch check
modules. Grow the attempt-store type to cover the landing path's
`LandingStores` use. Add the typed start service to `AttemptRunServices`
and an optional `AgentLaunches` constructor argument, both defaulting to
`started`. Add the MakeMe launch-machine builder only in slice 2, its first
consumer. External behavior is unchanged. This enables slice 2. Slices 4 and
5 consume the start service.

Proof: Dashboard typecheck passes. The 16 owner-path specs from the premise
probe pass unchanged on the machine default, as do the landing specs that
use `machineLandingStores` (`retained-landing-after-expiry`,
`server/landingPinRecovery`, `server/landingRecordPersistence`).

### 2. Continue an interrupted attempt from composed kept state

Type: Behavior
Status: planned
Estimate: 15–20 active minutes.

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

### 3. Admit Starts from composed kept state

Type: Behavior
Status: planned
Estimate: 15–20 active minutes.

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

### 4. Drain and settle accepted attempts from composed state

Type: Behavior
Status: planned
Estimate: 15–20 active minutes.

Pre-condition: an accepted attempt whose outcome write is held in the
composed store. Trigger: drain, then a Start and a Continue. Result: both are
refused, and drain resolves only after the outcome is durably kept. Change
waits and worker handoff answer from the same state.

Convert `accepted-attempt-settlement`, `agent-launch-{change-wait,worker-handoff}`,
`dashboard-update-drain` and `settled-attempt-reconciliation`. A held store
write is an ordinary promise in the in-memory store. It replaces the drain
spec's `heldWrites` hook and the worker-handoff spec's `node:fs/promises`
mock on the attempt file. The `vi.spyOn(launchStart, "started")` in both
specs becomes the start service argument.

Proof: the five specs pass. Resolving drain before the held write fails the
drain case in a scratch edit. Revert it.

### 5. Hold the duplicate-start gate with a start stand-in

Type: Behavior
Status: planned
Estimate: 15–20 active minutes.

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
slices 2–5 and report both. A speed claim needs a matched pair without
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
| Drain refuses and waits for the durable outcome | 4 | `dashboard-update-drain`, `accepted-attempt-settlement` |
| Unreadable state starts nothing; real file moved aside | 3 | `agent-launch-open-session`; `launch-attempt-retention`, machine-json specs |
| Duplicate start answers duplicate, one native launch | 5 | both duplicate specs; gate-off discrimination |
| Duplicate specs pass near load 20 at default timeout; selection no slower | 5, final | load-recorded runs; final comparison |
| No stubbed `HOME`/mounted configuration in decision cases; no new test-support wrapper | 2–4 | `grep` of converted specs; `git diff --stat dashboard/test-support` shows only removals |

## Readiness

Slice-plan refinement was not needed. The four Behavior slices follow the
seed's key examples, each with one proof loop. They are preceded by one
Structure slice that introduces the launch-machine argument its first
Behavior needs. The cumulative design is one launch-machine argument over
one attempt-store type, plus one start service. Every decisive premise row records the
consuming spec run. This review identified no remaining slice-specific
concern.
