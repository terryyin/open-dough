# Hold the duplicate-start gate with a start stand-in

**Identity:** SEED-413#hold-duplicate-start-gate

**Source:** [Hold the duplicate-start gate with a start stand-in](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#hold-duplicate-start-gate)

## Goal and scope

Developers changing the duplicate-start gate get cases that pass under load
with the default timeout. The start those cases wait on is a held stand-in,
not the real `execution-start.mjs` pipeline.

- Included: `agent-launch-duplicate` and `agent-launch-codex-duplicate`.
  They hold the attempt run's start, compose attempts, records, and checkout
  with `makeMe.aLaunchMachine`, and keep the native fake as the launch count.
  The start service is a replaceable `started` on `AttemptRunServices`,
  defaulting to `launchStart.started`. This story adds it when
  [settlement and drain](https://github.com/terryyin/open-dough/blob/74b744bedd7579bda92c296fa69c01f044630824/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#settle-and-drain-from-composed-state)
  has not. The existing `command` field stays the script call inside the
  real pipeline.
- The 30 s polls and 60 s per-test timeouts come out. The Codex 3 s poll
  becomes a wait until the stand-in is entered.
- The start-less case in each spec deletes `preparation-assignment.mjs` and
  keeps the real start. That case is the one that observes the missing script.
- The held start does not write `preparation`. The real start does. Held
  cases do not require that field.
- Exclusions: the other start-pipeline specs, and runner removal.
- Assumption: the launch end-to-end journeys keep the real process, so this
  plan changes no end-to-end spec. `startOrigin` stays for the project the
  fake native and the start-less script use.

## Current decisions

- Apply [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  The start service is a production argument on the attempt run, defaulting
  to today's `started` call. Do not add a module under `dashboard/test-support/`.
  Both specs already select MakeMe (`makeMe: true`, `pageObjects: false`).
  Grow `LaunchMachineBuilder` only when a state the specs need cannot be
  expressed. Data comes from the installed
  [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) selection.
- Do not hold `AttemptRunServices.command`. That value is passed into
  `started`, so the pipeline still runs. The sibling story's spies on
  `launchStart.started` stay until that story; this plan does not migrate
  `agent-launch-worker-handoff`, `agent-launch-change-wait`, or
  `dashboard-update-drain`. The default call remains the same `started`
  binding those spies patch.
- The stand-in returns a session start the run already accepts:

  ```ts
  {
    kind: "session",
    handoff: { established: {} },
    workspace: folder,
    publication: { kind: "published", identity, revision },
    storyTitle,
  }
  ```

  An ad-hoc launch whose publication is `none` never reaches native: at
  `4fea3768e`, `startedRun` refuses it `start-refused` because the start
  has no story. The published identity is what lets the run continue. The
  cases do not assert that identity. The test holds the returned promise
  and releases it. While it is held, a second accept is the duplicate
  answer and the native count does not increase. After release the run
  launches once.
- [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps attempts and records on the machine. The file layout stays. These
  specs read them through the `LaunchMachine` `acceptLaunchRequest` already
  takes. Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare the same 13 cases, the waits and configuration setup removed, and
  elapsed time.
- If [admit Starts](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate)
  has already threaded `LaunchMachine` through `AgentLaunches`,
  `LaunchAttemptOwner.attempts`, `replacementWriterBlock`, and `attemptRun`,
  use those parameters. Do not add a second set.
- `agentLaunches.ts` is 245 lines. Add the start service beside `command`.
  If that edit would pass 250 lines, move `runAttempt` into `launchRun.ts`.
  The other files this plan edits are under 250 with room.
- Keep the default test timeout. Vitest's unset timeout is 5 s. Each slice
  estimate is within 15 active minutes. Read only the files the slice names.

## Decisive premises

Observed in this preparation workspace at `4fea3768e` on 30 November 2026.
Host: macOS on AC, Node 24.21.0, load average 20.72, 19.92, 16.24 at the
baseline. Each command ran under
`caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '<selection>' --workers=1`.
The stand-in edit was reverted. `git status` afterwards was clean.

| Premise | Observation | Result |
| --- | --- | --- |
| The two specs pass today, and the default timeout is already too small for the real pipeline | Both specs, one worker | 13 passed in 47.88 s. Claude gate-after-acceptance 5153 ms on a 60 s timeout. Distinct Claude instructions 4853 ms. Codex gate-after-acceptance 3331 ms. Start-less: Claude 574 ms, Codex 264 ms. |
| A session start with a published story can stand in for `started` | Scratch in `startedRun`: when `DOUGH_SCRATCH_STAND_IN=1`, skip `started` and return the session value in Current decisions. Claude spec, then Codex spec. Reverted. | Claude: 6 passed, the 5153 ms and 4853 ms cases in 676 ms and 636 ms. Codex: 5 passed, gate case 334 ms. Both changed-choices cases failed only on `preparation.identity`, after the single native launch and the original instruction had passed. A publication of `none` left ad-hoc cases at 0 native launches and `start-refused`. |
| The start-less assertions do not show that the real start ran | The same scratch also ran the start-less case | Claude 485 ms and Codex 237 ms passed, including no `preparation`. The baseline changed-choices case, with the script present, recorded `preparation.identity`. The start-less case therefore keeps the real `started` call. |

## Ordered slices

### 1. Offer the attempt run's start as a service

Type: Structure
Status: planned
Estimate: within 15 active minutes.

Add optional `start` on `AttemptRunServices`, defaulting to the current
`started(...)` call, and thread it from `AgentLaunches` the same way
`command` is threaded. No spec edits. External behavior is unchanged. This
enables slices 3 and 4.

Read `dashboard/server/launchRun.ts` and `dashboard/server/agentLaunches.ts`
only. If settlement has already added this service, stop after confirming
the default is `launchStart.started`.

Proof: `npm run typecheck:dashboard`. The two duplicate specs and
`agent-launch-worker-handoff`, `agent-launch-change-wait`, and
`dashboard-update-drain` pass unchanged.

### 2. Read admission and the run from one machine

Type: Structure
Status: planned
Estimate: within 15 active minutes.

Thread the existing `LaunchMachine`, defaulting to `machineLaunch`, through
the reads these specs make, when those parameters are not already there:

- `AgentLaunches` passes it to `acceptLaunchRequest` and `attemptRun`.
- `LaunchAttemptOwner.attempts`, which `acceptLaunchRequest` calls for an
  ad-hoc continuation. `acceptLaunchRequest` passes its machine.
- `replacementWriterBlock`'s checkout read.
- `attemptRun`'s checkout, its reporting keep, and the store root it passes
  to `started`, today `homedir()`.

No spec edits and no builder changes. External behavior is unchanged. This
enables slices 3 and 4.

Read `dashboard/server/agentLaunchAccept.ts`, `launchAttemptOwner.ts`,
`launchPreAcceptance.ts`, and `launchRun.ts` only.

Proof: `npm run typecheck:dashboard`. Both duplicate specs pass unchanged
on the default machine.

### 3. Hold Claude duplicate starts at the start service

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

Pre-condition: a composed machine whose checkout is the origin project, and
a start service that does not resolve until the case releases it. Trigger:
a Claude Start, then a second identical Start or one with changed choices,
then release. Result: the second Start is `uncertain` / `unconfirmed`, the
native fake does not gain a launch while the start is held, and release
yields one `launched` outcome and one record. The changed-choices case
keeps the original instruction and does not require `preparation`.

The start-less case deletes `preparation-assignment.mjs`, passes no
stand-in, and still asserts one launch and no `preparation`.

Convert `agent-launch-duplicate`. Drop `vi.stubEnv("HOME")`,
`mountProjectConfiguration`, the 30 s polls, and the 60 s test timeouts.
The case waits until its stand-in is entered. Records are the composed
machine's records. The start-less case may pass the machine root as the
real start's store and `HOME`; it does not stub `HOME` for the dashboard's
own reads.

Proof: the spec passes at one worker with the default timeout and no `HOME`
stub or mounted configuration. In a scratch edit, `alreadySubmitted`
returning undefined fails the first case. Revert it.

### 4. Hold Codex duplicate starts at the start service

Type: Behavior
Status: planned
Estimate: within 15 active minutes.

The same rule for Codex. The 3 s poll on thread or turn calls becomes the
wait until the stand-in is entered. Blank starts still record no turn.
Changed choices keep the original instruction and do not require
`preparation`. The start-less case keeps the real start.

Convert `agent-launch-codex-duplicate` the same way as slice 3.

Proof: the spec passes at one worker with the default timeout and no `HOME`
stub or mounted configuration. In a scratch edit, `alreadySubmitted`
returning undefined fails the instruction case. Revert it.

## Proof and local gate

| Promise | Owner |
| --- | --- |
| The attempt run's start is replaceable and defaults to today's `started` | Slice 1 |
| Admission, listing, and the run read one machine, defaulting to this machine | Slice 2 |
| Claude duplicate answer, one native launch, no `preparation` from the stand-in, start-less real start | Slice 3 |
| The same for Codex, including a blank start with no turn | Slice 4 |
| Both specs pass at the default timeout, against 13 cases in 47.88 s at `4fea3768e` with the Claude gate case at 5153 ms | Final comparison |

Each slice runs its focused proof through
`npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR npm run --silent test:dashboard:backend -- '<selection>' --workers=1`,
plus `npm run typecheck:dashboard` where the slice changes types. After
slice 4, the final comparison runs
`'launches/agent-launch-(duplicate|codex-duplicate)\.spec\.ts$'`
and records the load. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure. This plan requires no full local suite. Hosted CI runs
the backend groups after publication.

## Plan review

Refinement was not needed. Slice 1 is the start seam and slice 2 is the
machine seam those cases use; slices 3 and 4 are one rule on two hosts,
split so each slice reads one spec. The stand-in shape and the
`preparation` boundary were observed. This review found no remaining
slice-specific concern.
