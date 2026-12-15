# Start Codex Cloud work and open its terminal from the dashboard

**Identity:** SEED-339#run-open-dough-tasks-in-the-cloud

**Source:** [Start Codex Cloud work and open its terminal from the dashboard](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-open-dough-tasks-in-the-cloud)

## Goal and scope

From a queued story start Refinement, or from a ready Trunk Mode story
start Execution. Open the corresponding Codex Cloud terminal from the
launching dashboard, respond and reopen the same thread. Assume a
connected project, published input, default settings and normal tracked
workflows. The dashboard can stay online. Defer unattended completion
and return after sleep to the [next story](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#finish-codex-cloud-work-while-offline).
Exclude wait detection, alerts, other dashboards, advanced options and
recovery from ambiguous submission.

## Current decisions

- Extend the existing launch request and Codex session in
  `dashboard/src/launchRequest.ts` and `hostSession.ts`. Cloud is a choice
  of where Codex runs. Keep the existing local meaning of saved records
  and requests. Use the host's thread ID to reconnect and the story's
  recorded identity for project work.
- PFE: `dashboard/server/launchRun.ts` starts a local workflow before
  sending native input. Select the cloud path before creating a local
  claim, workspace or reporting files. Keep project, eligibility, CI
  and publication checks. Reuse the workflow invocation and developer
  instruction from `hosts/codex/input.ts`. Have the installed skill in
  the cloud verify project, story and published base and own the sole
  announcement or Take. Do not pass a local path or a loopback callback.
  Keep approval and delivery authority explicit at Start.
- Reuse the machine launch store, story sessions and terminal transport.
  Local Codex attachment currently requires a live local endpoint and
  workspace. Cloud attachment uses the saved thread instead. Do not
  invent activity to unlock a terminal. Git on origin still establishes
  published results. Keep the native thread and messages off the backlog.
- Follow [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002 §5](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution).
  Follow [Share one refresh](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  for Board reads. Use [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [plain Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [act as soon as allowed](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  Exercise production entry points. Add no test support wrappers.
  No expected production edit starts over 250 lines. Keep local
  observation separate from attachment. Both `hosts/codex/sessions.ts`
  and `src/launchRecord.ts` are at 250, so separate cohesive new behavior
  instead of growing them.

## Execution context

Julia-chan (`dashboard-territory.local-open-dough`) continues the established
Story Branch start in
`/Users/terryyin/git/open-dough/.worktrees/start-codex-cloud-work-and-open-its-terminal-fro`.
The integration checkout is `/Users/terryyin/git/open-dough`.
The Take on `origin/main` and initial publication on
`origin/codex/start-codex-cloud-work-and-open-its-terminal-fro` are
`fd848e01b2e164ca36a514f6e2cb2c8693800d56`, based on
`29eaa3653a0007515c6910380f2474383ccf08cb`.
GitHub Actions workflow `ci.yml` (CI) observes pushes to the story branch.

The developer authorized the paid probes in the private disposable project
`terryyin/open-dough-cloud-probe`. Use its project CI adapter, which checks
the directions from fetched Git commits. The active GitHub Actions workflow
there produced no runs during setup.

## Decisive premises

| Operation | Evidence and limits |
| --- | --- |
| Send either local action to Codex | At `401df4402` with Node 24.21.0, `node --experimental-transform-types --input-type=module` parsed Codex story requests with `location: "cloud"` through `agentLaunchRequestSchema.parse`. Both dropped that field. `codexInput(request, "/local")` produced the correct skill invocation and a local skill path. `hostSessionSchema.parse` accepted a Codex ID and name without a continuation. That alone gives no hosted attachment. |
| Submit and interact | 2026-12-15, CLI 0.177.3, [native trials](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#native-evidence). `codex exec --cloud --json` from the GitHub project emitted a thread ID. `codex resume --cloud --no-alt-screen <id>` let a second terminal answer a question in the original turn. The dashboard's local `codexSessions` returned unavailable. The new path must work independently of that observation. |
| Start an installed workflow in the cloud | At `142dfcf55`, CLI 0.177.3 still advertises the trial's cloud execution and resume flags. The trial proved direct publication and conversation access. Slice 1 checks real hosted assignment and acceptance before integrating. |
| Proof entry points | At `142dfcf55` `npm run --silent test:e2e -- --list e2e/launches/agent-launch-preparation-codex.spec.ts e2e/launches/agent-launch-start-codex.spec.ts e2e/launches/agent-launch-codex.spec.ts --reporter=list` selected three Chromium cases on 2026-12-15. They cover local behavior only. No prior pass is claimed for cloud work. |

## Ordered slices

### 1. Confirm a hosted story starts exactly once

Type: Behavior
Status: done

Behavior: in an authorized disposable connected project, submit the
normal installed action using `codex exec --cloud --json`. Observe the
first published assignment and open the thread while still connected.
Use a queued refinement and a separate ready Trunk Mode execution as
examples of this same handoff.

Proof: for each record the revision, CLI version, accepted input event,
thread ID and single corresponding Preparing or Taken publication.
Confirm the correct skill and story without a local workspace handoff
or local callback. Use normal release or completion for the disposable
assignments. Stop and revisit the handoff if the hosted action cannot
start, prove acceptance or own its claim. This paid probe needs separate
authorization. It does not depend on a disconnected run.

**Observed 2026-12-15.** Installed the distribution from `fd848e01b` in
the isolated library project. Codex CLI 0.177.4 accepted both inputs.
Each `codex exec --cloud --json` emitted `thread.started` with an ID,
then `turn.started` without a turn ID. Use that second event to confirm
input. A simultaneous `codex resume --cloud --no-alt-screen <id>` showed
the same skill and story in the hosted checkout. Neither prompt supplied
a local path, assignment or callback. Both turns completed. Inspected
the input and event logs and terminal captures in the worktree's Git
evidence directory and independently fetched the following history.

- `npm run --silent lint -- --authored && python3 "$ev/native.py" refine`
  passed. At `60c3c3563ab8b3bbd98a0191be7e39692b1328d3`,
  `$dough-story-refinement SEED-001#reading-room`, thread
  `6b212a66-5284-83ec-861b-9d2a59f6b0a7`. Exactly one preparation profile
  added at `0bd1bad9691a81b8d67c964287238355e7ce1545`, removed at
  `7f3eed8`. Queued and ready after session record `1e02ac4`.
- `npm run --silent lint -- --authored && python3 "$ev/native.py" execute`
  passed. At `faa40dd985fc423c3da30deaa80d1859243fc3dc`,
  `$dough-execute-plan SEED-002#return-books --trunk`, thread
  `6b212bb6-ce88-83ec-bad6-b5d66c50e0b3`. Backlog moved to Taken once
  at `2187e3e1e210a23189b21ac11b2b394705fe8f9c`. The README changed at
  `b66a066`. Done and release at `4ec3a1f`, session record `0153e89`.

### 2. Start cloud refinement from a queued story

Type: Behavior
Status: done

Behavior: a developer chooses Codex Cloud in Refinement and starts a
queued story. The story shows a single hosted session once accepted.
An ordinary local start retains its existing behavior.

Proof: exercise the Board against a controlled Codex process boundary.
Check the actual submitted project, story, skill, base and instruction,
one submission, no local assignment or local reporting path, and the
saved thread on the right card. Distinguish thread creation from acceptance.
A refusal must not look like a confirmed launch. Terminal access follows
in slice 3.

**Observed on the slice 2 changes.** In
`e2e/launches/agent-launch-cloud-codex.spec.ts`, the built Board called
the controlled CLI once with the expected project, published SHA, skill,
identity and instruction. Acceptance recorded launch with no local
publication. The saved thread and confirmed input appeared on the card
without a local workspace or callback. Dashboard shutdown ended its CLI
client and retained that session. A refusal after thread creation showed
the error and saved no session. The pre-change test stopped at the absent
choice. The first acceptance check also caught incorrect local startup
metadata. Corrected the macOS path assertion to compare physical paths.

Passed in this checkout on AC, using one worker. The focused command
selected the two cases above. The wider gates included local starts,
follow-ups, terminal reopen and stored sessions.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches frontend-tests/sessions && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches backend-tests/sessions
```

Frontend 265 passed, backend 847 passed with one session replay benchmark
skipped. Both local gate commands below passed, including 297 browser tests.
Worktree evidence: `s2-close`, `s2-readers`, `s2-board` and `review2-type`.

### 3. Open and reopen the original cloud terminal

Type: Behavior
Status: done

Behavior: open the session from the story, send a follow-up, close the
terminal, reload and reopen. Use the same hosted thread each time.

Proof: through the built dashboard and terminal, observe the exact resume
target and response to input. Count one initial submission across both
opens. Repeat with the local daemon unable to read the hosted ID.
Retain local terminal behavior. Repeat the refinement example through the
dashboard in the authorized project and confirm the response arrives
in the hosted thread.

**Observed on the slice 3 changes.** On AC, the focused command below
passed nine Chromium cases. The cloud refinement journey in
`agent-launch-cloud-codex.spec.ts` observed the exact native resume arguments
twice, typed input and its echo, one initial invocation and no local daemon
read, even with the hosted thread configured absent. Omitting the ID failed
the exact argument assertion. Local Codex input, readiness and reopen passed.
The card now says “Hosted session” without suggesting a local fallback.
Dashboard typechecking passed.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/terminals/agent-terminal-codex-page.spec.ts e2e/terminals/agent-terminal-pending-readiness-input.spec.ts e2e/sessions/agent-terminal-done-codex-page.spec.ts
```

**Native acceptance, 2026-12-15.** Ran `npm run --silent build:dashboard`
and `npm run --silent preview:dashboard -- --port 43539 --strictPort`
with an isolated dashboard home. From the Board at published
`37fa4138e39b3263b8cf7c55b2ab1e507e6e5e00`, started cloud refinement for
`SEED-003#find-printer` once with CLI 0.177.4. Session
`6b213cc8-9cd8-83ec-84c5-5e69e562a09f` asked for the library code after
Preparing at `fc7f2e3`. The first automated key burst left the reply in
the composer. After reopening the thread and verifying no submitted reply,
entered the text, observed it and pressed Enter separately. The agent
echoed ELM528. Closing, reloading and reopening the same session showed
the exchange and the release at `8f7b7e1`. An independent fetch confirmed
one assignment, its release and the session record at `204247d`.
Worktree evidence: `s3-live`, `s3-reply`, `s3-separate-enter`, `s3-history`.

Post-review terminal admission, session controls, local reopen and hosted
reply gates passed with 74 backend, 166 frontend and 67 browser cases.
The native resume command and saved thread were unchanged by review.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/terminals backend-tests/sessions/session-workspace-retirement-boundary.spec.ts backend-tests/sessions/agent-terminal-reopen.spec.ts backend-tests/sessions/agent-launch-codex-open-polling.spec.ts backend-tests/launches/agent-launch-host-identity.spec.ts backend-tests/launches/agent-launch-codex-startup.spec.ts && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches/follow-up-availability.spec.ts frontend-tests/sessions frontend-tests/terminals
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/terminals e2e/sessions/agent-terminal-done-codex-page.spec.ts e2e/sessions/agent-launch-codex-observation e2e/sessions/session-workspace-retirement e2e/review/recently-done-one-shot-review.spec.ts
```

### 4. Start cloud execution and interact with its terminal

Type: Behavior
Status: done

Behavior: start a ready Trunk Mode story with Execution in Codex Cloud.
Open the execution terminal and reopen it on the launching dashboard.

Proof: reuse the Board journey with the execution skill, story, base and
authority. Observe one submission, one hosted Take, and both opens on
the same thread. A completed turn without published closure leaves the
story Taken. Confirm the live execution example in the authorized project.

**Observed on the slice 4 changes.** The original execution dialog
failed the new cloud-choice check. With the change, the Board and the
server require Ready, eligible Trunk Mode work. The server checks the
story, plan and base CI at the same freshly verified origin revision.
The execution journey confirmed a failing base before submission and
observed one hosted instruction, no local claim or callback and a single
Take published from a separate clone by the installed command. For
explicit `--trunk`, the receipt gives the base and accepted revision.
The published agent profile records the mode. Turn completion left the
card Taken and two opens used the same resume ID after reload. Changing
mode, withdrawing readiness or blocking a dependency prevented launch.

**Native acceptance, 2026-12-15.** Built and previewed the dashboard
with the same isolated home and commands as slice 3. At published
`204247da2465d158f33f624d6524c97b2b6e5d8b` started execution once on
`SEED-004#locate-lockers` with CLI 0.177.4. Fetched the single Take
`f189bd6546cc47daecad744686c24719edd14c97` and checked Sola-chan's
Trunk Mode profile. The first terminal observation ended while Codex
was working. Reopened thread `6b2147ed-0508-83ec-b990-50e30a28d0a5`
on the Taken card, saw the question, sent OAK374 and observed the
agent echo it. Closed, reloaded and saw the reply on the same thread.
An independent fetch showed the directions at `4cc6e28`, the release
and Done record at `824aff8` and the session record at `f5486ef`.
Worktree evidence includes `s4-live`, `s4-take` and `s4-reply-reopen`.

Independent refactoring split the test steps and isolated receipt reads
in the fixture. The resulting seven cloud cases and dashboard typecheck
passed. On AC with one worker the additional readers passed 219 frontend
and 539 backend checks. The local launch and session gate below passed
302 browser cases. Evidence includes `s4-review-cloud1`, `s4-review-type1`,
`s4-readers` and `s4-board`.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-execution-codex.spec.ts e2e/launches/agent-launch-cloud-codex.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches frontend-tests/stories frontend-tests/navigation/frame-launch-look.spec.ts frontend-tests/observation/published-work-confirmation.spec.ts && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches backend-tests/review/board-confirmation.spec.ts backend-tests/review/launch-base-fresh-git.spec.ts backend-tests/observation/authenticated-branch-read-boundary.spec.ts backend-tests/intent/landed-ci-verified-trunk-later-build.spec.ts backend-tests/runtime/serving-modes.spec.ts
```

## Story obligations

### G1. Open a hosted thread
Reported: slice 2 — "Cloud terminal access follows in slice 3."
Story clause: "The developer can close and reopen the terminal while the dashboard is running."
Disposition: proved by slice 3: Reopen the same hosted refinement in agent-launch-cloud-codex.spec.ts and native acceptance above

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Use [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
for native acceptance and retain the actual observations in the owning
slices. Use an isolated project and authorized cloud account for the
probe and native acceptance. Record unavailable observations as pending. Keep paid runs out of CI.

For slices 2–4 use Playwright in `e2e/launches/` beside the selected
Codex journeys. Use the existing dashboard page objects, a controlled
provider boundary and real launch persistence. Check the submitted
instruction and interactive terminal independently of fixture setup.
Show the new assertion fails when the cloud choice or resume ID is lost.
For the new launch option, run the existing launch and session readers
including local starts and terminal reopen. Run the dashboard typecheck
on the changed contracts. Apply the [proof selection rule](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect)
to any additional affected readers.

Local gate on a fully awake Mac on AC power, verified with `pmset -g batt`.
Check competing work and load before long runs. Start with one worker and
reassess before running. The executing agent owns the verdict.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches e2e/sessions
```

## Review

The [original plan](https://github.com/terryyin/open-dough/blob/ea973b6afda43959e02b2e2e9a116ff0b184c877/.planning/slice-plans/1007-start-codex-cloud-work-and-open-its-terminal/PLAN.md)
had no started slices. Keep its launch and reopen journeys (3–4) and
the live part of 5 here. The paid start check bounds the common handoff.
Each launch has its own thread. Both actions use the same way to reopen
it. Each slice fits one proof loop within the active time budget.
The unattended work in 1–2 and the return checks in 4–5 move to the next story.

## Execution complete

Product advice: Keep the queue order. Both interactive workflows now
have native and automated evidence on the launching dashboard. The next
story already covers the remaining question of delivery and return
after sleep, which these online runs cannot settle.
