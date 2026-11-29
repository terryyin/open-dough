# Prove launch outcomes without the real start pipeline under load

**Identity:** SEED-413#start-launch-specs-without-the-start-pipeline

**Source:** [Prove launch outcomes without the real start pipeline under load](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline)

## Goal and scope

On a loaded machine, developers get the same result as CI from the eleven
launch specs the seed lists. Cases whose subject is the dashboard's handling
of a start answer get that answer from a stand-in at the installed start
command call. Only cases that observe the real start's own effect keep the
real start.

- The installed start command call becomes a production argument. Its
  default is today's `runStartCommand` in
  [startCommand.ts](../../../dashboard/server/startCommand.ts). Every caller
  receives it as an input: `runStartScript` in
  [executionStartCommands.ts](../../../dashboard/server/executionStartCommands.ts)
  (story and unattached `start`) and the `draft` in
  [adHocStoryAdmission.ts](../../../dashboard/server/adHocStoryAdmission.ts).
  The argument reaches them through `StoryStartInputs` in
  [startWorkflows.ts](../../../dashboard/server/startWorkflows.ts) and
  `started` in [launchStart.ts](../../../dashboard/server/launchStart.ts).
  It enters from `AttemptRunServices` in
  [launchRun.ts](../../../dashboard/server/launchRun.ts) and from the
  services of `LaunchAttemptOwner` and `AgentLaunches`. The output stays
  `StartCommandOutput`, so `readStartResult`, `readDraft` and the refusal
  table stay under test.
- The stand-in answers are built with MakeMe: accepted, prepared, draft,
  stopped (with or without recovery) and unreadable output. A held answer
  waits on an ordinary promise that the case resolves. Where the case
  observes the workspace, the stand-in makes it with one
  `git worktree add` (see decisive premises).
- Real start kept: `isolated-start-before-establishment`'s two
  worker-interruption cases (they kill the real start worker);
  `execution-checkout-start-stops`' "answers nothing readable" case (an
  instant replaced script whose output reading is the subject); and
  `agent-launch-preparation-continuation-refusal` (it runs
  `preparation-assignment.mjs` itself, interrupted by a commit hook).
- Exclusions: the two duplicate specs and the `Started`-level start service
  belong to [plan 896](../896-prove-launch-attempts-with-typed-state/PLAN.md).
  The seed lists request admission, runner removal and other launch specs
  as out of scope. Making the installed start cheaper is not planned. The
  baseline shows that every kept real-start case passes at load ≈39, above
  the evaluation load (see premises). Execution reassessment reopens this
  only on a failing kept case at load ≈20.
- Assumption: the launch E2E journeys keep observing the real start, Git
  and native boundaries, so this plan changes no E2E spec.

## Current decisions

- North Star: [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  The command is a production argument with the machine default, not a
  `vi.mock` or a rewrite of the installed script. Test data uses the
  installed [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  selection: extend `makeMe` with start command output builders and add no
  helper module. `recordStarts` and `holdStarts` in `test-support/support/`
  only lose callers. They stay for the kept real-start cases.
- PFE: plan 896 adds a `start` service on `AttemptRunServices` that defaults
  to `started`. This plan's command argument sits beneath it. `started`
  passes the command on, so the two compose. Whichever lands first, the
  other reuses the same `AttemptRunServices` field set, and neither replaces
  the other. A seam at `started` would skip the kept-start store, the
  origin gate and the timeout warning, which are the subject of slices 4
  and 5. A seam at `runStartScript` alone would leave the `draft` real.
  That is why the seam is the command call.
- An assertion on the start's own effect (a moved `origin/main`, a
  worktree the start made, recorded start argv) becomes an assertion on the
  stand-in's answer or its recorded call only where a
  `Distribution/tests` spec of `execution-start.mjs` proves that effect.
  Name that spec in the slice's proof. Otherwise the case keeps the real
  start.
- Keep the default test timeout. Add no waits or per-test timeouts. Where
  the start is the hold point, replace 3 s `vi.waitFor` polls on hold files
  with an await on the stand-in's arrival.

## Decisive premises

Observed in this preparation workspace at `fc8c8a493`, macOS on AC,
Node 24.21.0, on 29 November 2026, with the command form
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <spec>`.
All scratch edits were reverted, and `git status` showed only planning
files.

| Premise | Observation | Result |
| --- | --- | --- |
| The eleven specs are fragile under load today | All eleven, unchanged, at load ≈39 | 43 of 44 passed in 66.3 s. The `execution-checkout-start-stops` timed-out case failed its 3 s `vi.waitFor`. Thirteen cases took 3.0–4.8 s against the 5 s timeout. |
| The kept real-start cases pass at the evaluation load | Same run | `isolated-start-before-establishment:158` ×2 took 3.9 s and 4.4 s, the preparation-refusal cases took up to 4.1 s, and "answers nothing readable" passed. All passed at load ≈39, which is above the evaluation load of ≈20. |
| An instant answer at the command call still reaches native dispatch, records and reporting | Scratch `vi.mock` of `runStartScript` in `agent-launch-model-boundary`. It answered `accepted` (publishedSha = project HEAD) for story starts and `prepared` for unattached starts, at load ≈64 | 7 of 8 passed. "Chosen model and alias" failed: the reporting block was missing because a bare `mkdir` workspace has no installed skills. |
| The same, with the workspace the case observes | Same stand-in, creating the story workspace with one `git worktree add -b <branch>`, at load ≈80 | 8 of 8 passed in 0.31–1.0 s each (5.8 s file). Before, with the real start at load ≈39, they took 2.7–4.2 s. |
| A held answer at the command call drives the timeout and continue path | Scratch `vi.mock` of `runStartCommand`, holding `start` on a promise (the case's hold replaced by it), in the `execution-checkout-start-stops` timed-out case at load ≈41 | Passed in 1.9 s: `uncertain`/`timed-out`, the kept start, the arrival observed, and Continue launching with landing authority. The real ad hoc commands after release took 162, 172 and 694 ms. |

## Ordered slices

Spec paths are under `dashboard/backend-tests/launches/`, with `.spec.ts`
omitted.

### 1. Give the dashboard's start its installed command as an argument

Type: Structure
Status: done
Estimate: 15 active minutes.

Thread one start command argument, defaulting to `runStartCommand`, from
`AttemptRunServices`, `LaunchAttemptOwner` and `AgentLaunches` through
`started`/`StoryStartInputs` to `runStartScript`, the unattached start and
the ad hoc `draft`. External behavior is unchanged. This enables slice 2.

Proof: `npm run typecheck:dashboard`. The eleven specs and the receivers
the consumer trace names for `runStartCommand`/`runStartScript` pass
unchanged.

Delivered: `StartCall` (`command`, `noteWorker`) and `callStartCommand` in
[startCommand.ts](../../../dashboard/server/startCommand.ts) are the one
home of the `runStartCommand` default. `AgentLaunches` takes the command as
its second constructor argument and passes it as `AttemptRunServices.command`;
`LaunchAttemptOwner` needed no change because it receives that `AttemptRun`.
Preparation (`runningPreparation`, `runPreparationCommand`) honors the same
argument, still defaulting to the real start. Proof: typecheck; the eleven
specs 44/44 at load ≈22 and again 44/44 at load ≈30 after refactoring; the
receivers `agent-launch-start`, `agent-launch-start-refusal`,
`ad-hoc-borrowed-start`, `admitted-session-competing-claim`,
`agent-launch-preparation-(start|stops|resume)`, `session-policy-installation`
and `sessions/agent-launch-session-options` 34/34. One rerun at a load spike
(30→77) failed 11 of 44 on 5 s timeouts in real-start cases, the fragility
slices 2–5 remove. Learning for slice 2: test support already names a
different `StartCall` (recorded argv/cwd) in
`test-support/support/startSessionLanding.ts` and
`unattachedLaunchAssertions.ts`; rename it where a spec would import both.

CI repair (run 46213564985/1, e2e shard 4): `board-refresh-recovery.spec.ts`
"an automatic check that named B…" raced a fresh automatic check of C that
legitimately confirms C anew; the final step now waits for answers with page
time still. Cause, reproduction and the stale guard-discrimination claim are in
[the diagnosis record](diagnosis-board-refresh-recovery-172.md).

### 2. Prove the chosen model and effort with an instant start

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: a Claude or Codex story or ad hoc request with a chosen
model or effort, and the stand-in answering instantly (`accepted` with a
worktree for story starts, `prepared` for unattached starts). Trigger:
Start. Result: the native fake receives the chosen model and effort, the
record keeps the alias, and no `execution-start.mjs` process runs.

Add the MakeMe start command output builders. Convert
`agent-launch-model-boundary` and `agent-launch-codex-model-boundary`.

Proof: both specs pass. With the stand-in in place, a scratch change that
drops the model from the native request fails the model case.

Delivered: `makeMe.aStartCommand.please()`
([startCommandTestData.mjs](../../../Distribution/tests/support/startCommandTestData.mjs))
is the instant stand-in, passed as `new AgentLaunches(marks, …)`. Corrected
premise: under the mounted `production` configuration an ad hoc launch is
admitted, so its command answers `draft` (drafted, on HEAD) and then
`start --admit` (`accepted`), not `prepared`; slices 4–5 hold or stop that
`--admit` call. A story start makes its worktree with `git worktree add -b`.
Proof: both specs 12/12 (0.4–1.4 s per case at load ≈31; 7.8 s for both at
load ≈8 after refactoring); removing `--model` at
`dashboard/server/hosts/claude/runtime.ts` failed the 4 model cases; a
`runStartCommand` that throws left all 12 passing. Slices 3–5 add held,
stopped and unreadable answers as `StartCommandBuilder` operations.

### 3. Prove lifetime, reporting settlement and follow-up admission with an instant start

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: the instant stand-in. Trigger: each spec's existing Start or
Continue. Result: each spec's existing assertions about the Codex
acknowledgment lifetime, the incomplete-reporting refusal and settlement,
and file follow-up admission, with no real start process.

Convert `agent-launch-codex-lifetime`,
`agent-launch-incomplete-reporting-settlement` and
`agent-launch-follow-up-file-admission`. For the last one, the argument
goes through the `LaunchAttemptOwner` that
`backend-tests/support/doneStoryStart.ts` builds.

Proof: the three specs pass. With the stand-in in place, a scratch change
that skips the incomplete-reporting refusal fails "Continue refuses before
dispatch and names the missing helper".

Delivered: `agent-launch-codex-lifetime` (4 cases) and
`agent-launch-incomplete-reporting-settlement` (3 cases) answer at the
stand-in. `refusingClaim()` keeps a refused claim's workspace as recovery;
`takenBy(agent)` names the claim's agent. "A fresh Take…" no longer observes
origin or the Taken profile: the claim publication is proved by
`Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-claim-cases.mjs`
("installed startup publishes an isolated … claim to remote trunk"). "Continue
refuses…" asserts its Continue never calls the command. Discrimination:
skipping `refuseIncompleteKnownReporting` fails "Continue refuses…"; ignoring
the agent in `publishedAssignment` fails "A fresh Take…".
False premise: `agent-launch-follow-up-file-admission` never reached a start
command (`doneStoryStart`'s run is the receiving host's fake), so it needed no
conversion. It is still fragile under load: its refusal case (`:33`) took
3.2–5.2 s at load ≈16–22 at both `65b14c321` and the candidate, and failed
3 of 3 at load ≈21. The developer chose, on 29 November 2026, to close this
story without that repair and queue a follow-up story: about 58% of the case
is reading the same published completion once per Start request, a product
read outside the start command seam
([diagnosis](diagnosis-follow-up-file-admission-33.md)).

### 4. Hold a start at its command to prove admission holds and timeouts

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: the stand-in holds `start` (or the admission's `draft`) on a
promise. Trigger: Start, and Continue before and after release. Result:
nothing is dispatched while the start is held. A start past
`DOUGH_START_TIMEOUT_MS` answers `uncertain`/`timed-out` and keeps its
claim. Continue answers "still running" until release, then continues in
the execution checkout with landing authority and no second start. Once
released, an admitted session opens on its published Taken story.

Convert the three `admitted-session-start` cases and
`execution-checkout-start-stops`' kept-start and timed-out cases. Replace
their hold-file polls with awaits on the stand-in's arrival.

Proof: the converted cases pass, and the timed-out case's former 3 s wait
is gone (observed in premises). Applying the "moved origin" assertion rule
names the Distribution spec that owns the claim publication.

Delivered: `holding(operation, released)` holds the command on the case's
promise and exposes `arrival`. The held and timed-out cases moved, by
responsibility, to `execution-checkout-start-held` (the stop and unreadable
cases stay in `execution-checkout-start-stops`, which would otherwise exceed
250 lines). The timed-out case's 3 s hold-file poll became `await
start.arrival`, and it now also asserts "still running" before release; its
pre-existing wait for the released start to settle remains. Replaced
start-effect assertions cite
`workspace-publication-admission-owned-draft.test.mjs` (owned draft published
as Taken; nothing before an interrupted admission finishes),
`workspace-publication-admission.test.mjs` (default-checkout admission) and
`default-checkout-session.test.mjs` (`prepared`). Corrected premise: a
default-checkout auto-land ad hoc start first runs an unattached
`start --one-shot --default-main` answering `prepared`, then `draft` and
`start --admit`; an isolated `--admit` start makes its worktree. Proof: 29/29
across 7 files at load ≈10–12; Continue answering as released fails the
timed-out case; a throwing `runStartCommand` fails only the two scoped
real-start cases.

### 5. Answer stopped and kept starts at the command

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: the stand-in answers a stop before establishment, a stop
with recovery, an established start whose native launch or formatter
stops, or an existing-changes fingerprint flow. Trigger: Start, then a later
Start or Continue. Result: each spec's existing assertions. A stop before
establishment keeps nothing, and a later Start chooses its workspace
afresh. A kept established start resumes its workspace, branch, landing and
input without a second start. Existing changes are asked about until
confirmed.

Convert `execution-checkout-start-stops`' "stops before establishment",
`isolated-start-before-establishment`'s "stops before any workspace
existed", both `isolated-start-after-establishment` cases, and
`ad-hoc-existing-changes-start`. The kept real-start cases listed in scope
stay as they are.

Proof: the five specs pass. A scratch change that skips keeping the start
before the command fails "a native stop keeps the established start".

Delivered: `stopping(operation, status, error)` stops the first call of that
operation before any workspace. Corrected premise: a stop at `start --admit`
is kept for retry, so "stops before any workspace existed" stops the `draft`
(`source-refused`); only that keeps nothing. Both after-establishment cases
count one `start --admit` through a `vi.fn` around the stand-in. Replaced
start-effect assertions cite
`workspace-publication-admission-owned-draft.test.mjs`,
`workspace-publication-startup-source-cases.mjs` ("a failed fetch creates no
workspace or claim"), `default-checkout-session-refusal.test.mjs` and
`default-checkout-session.test.mjs`. Proof: 39/39 in 10 files at load ≈3;
disabling `keepEstablishedSession` fails both after-establishment cases; a
throwing `runStartCommand` fails exactly the three scoped real-start cases.

## Execution complete

Product advice: queue the developer-chosen follow-up story for file follow-up
admission under load: reuse the published completion's review for each synced
origin revision across admissions (about 58% of
`agent-launch-follow-up-file-admission:33`; consumers `storyReviewResultRead`,
`storyReviewAdmission` and follow-up admission), with the evidence in
[the diagnosis](diagnosis-follow-up-file-admission-33.md). No correction:
the start command seam, stand-in builder and spec conversions match the plan
and its recorded premise corrections. The kept real-start
`agent-launch-preparation-continuation-refusal:188` is the slowest remaining
case (4.5–4.7 s at load ≈33) but passes, so the scope rule leaves it as is.

## Proof and local gate

From the checkout root, use fresh absolute proof paths. Run long checks on
an awake macOS machine on AC under `caffeinate -s -i`, per
[AGENTS.md](../../../AGENTS.md). At each slice, run the slice's specs and
`npm run typecheck:dashboard`. Before slice 1 changes the signatures, trace
consumers with the [consumer-trace procedure](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#record-the-consumer-trace)
using the terms `runStartCommand`, `runStartScript`, `StoryStartInputs`
and `AttemptRunServices`. Apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff.

Final evaluation: run the eleven specs (twelve files since slice 4's split) together at a recorded load average
of 20 or more with the default timeout, and compare them with the baseline
premise (44 cases, 66.3 s at load ≈39). Compare relatively under matched
load, per the project's speed-under-load practice: rerun the baseline at
`fc8c8a493` in the same window, or report both runs with their loads. The
case count must stay at 44, and no observation may be lost.

```sh
proof=$(mktemp -d)
specs='launches/(agent-launch-(codex-)?model-boundary|agent-launch-follow-up-file-admission|agent-launch-incomplete-reporting-settlement|agent-launch-codex-lifetime|admitted-session-start|ad-hoc-existing-changes-start|execution-checkout-start-(stops|held)|isolated-start-(after|before)-establishment|agent-launch-preparation-continuation-refusal)\.spec\.ts$'
uptime; caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u OPEN_DOUGH_DASHBOARD_BACKEND_SPLIT -u FORCE_COLOR -u NO_COLOR OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof/launch-outcomes.json" /usr/bin/time -p npm run test:dashboard:backend -- "$specs"; uptime
```

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| Chosen model sent and alias kept with no start process | 2 | model-boundary specs; model-drop discrimination |
| Held admission dispatches nothing until release | 4 | `admitted-session-start` |
| Timed-out execution checkout start keeps its claim and continues | 4 | `execution-checkout-start-stops` timed-out case |
| A stop before a workspace keeps nothing; a later Start chooses afresh | 5 | `isolated-start-before-establishment:109` |
| Kept worktree resumed by Continue (real start where it is the observation) | 5, scope | `isolated-start-before-establishment:158` ×2 kept real |
| Unreadable installed start launches and publishes nothing | scope | `execution-checkout-start-stops` "answers nothing readable" kept real |
| All eleven specs pass near load 20 at default timeout; no slower | final | load-recorded run against the baseline |
| No new test-support wrapper and no added timeouts | 2–5 | `git diff --stat dashboard/test-support` shows no additions; `grep -n 'timeout' ` in the converted specs |

Final evaluation (29 November 2026, interleaved in one window, 22 synthetic
`yes` processes on 16 cores, all stopped afterwards): the twelve files' 44
cases passed 44/44 on `65b14c321` (load 29→33; 81.2 s and 54.9 s; up to 21
cases at 3 s or more) and on `ea5126c` (load 37→33; 29.6 s and 31.6 s; at most
3 cases at 3 s or more, the slowest the kept real-start
`agent-launch-preparation-continuation-refusal:188` at 4.5–4.7 s). Under
natural load ≈21, follow-up `:33` still fails on both revisions; that repair
is the queued follow-up story.

## Readiness

Slice-plan refinement was not needed. One Structure slice introduces the
command argument that its first Behavior needs. It is followed by four
Behavior slices, grouped by the stand-in answer they use (instant, held,
stopped or kept), each with one proof loop. The cumulative design is one
command argument with MakeMe output builders, and it composes beneath plan
896's start service. Slice 5's stopped and kept answers pass through the
same command seam and the same keep-ahead-of-the-command code that the held
premise run reached. The rule for start-effect assertions is decided per
case inside slices 4 and 5, against named Distribution specs. This review
identified no remaining slice-specific concern.
