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
Status: planned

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

### 2. Start cloud refinement from a queued story

Type: Behavior
Status: planned

Behavior: a developer chooses Codex Cloud in Refinement and starts a
queued story. The story shows a single hosted session once accepted.
An ordinary local start retains its existing behavior.

Proof: exercise the Board against a controlled Codex process boundary.
Check the actual submitted project, story, skill, base and instruction,
one submission, no local assignment or local reporting path, and the
saved thread on the right card. Distinguish thread creation from acceptance.
A refusal must not look like a confirmed launch. Terminal access follows
in slice 3.

### 3. Open and reopen the original cloud terminal

Type: Behavior
Status: planned

Behavior: open the session from the story, send a follow-up, close the
terminal, reload and reopen. Use the same hosted thread each time.

Proof: through the built dashboard and terminal, observe the exact resume
target and response to input. Count one initial submission across both
opens. Repeat with the local daemon unable to read the hosted ID.
Retain local terminal behavior. Repeat the refinement example through the
dashboard in the authorized project and confirm the response arrives
in the hosted thread.

### 4. Start cloud execution and interact with its terminal

Type: Behavior
Status: planned

Behavior: start a ready Trunk Mode story with Execution in Codex Cloud.
Open the execution terminal and reopen it on the launching dashboard.

Proof: reuse the Board journey with the execution skill, story, base and
authority. Observe one submission, one hosted Take, and both opens on
the same thread. A completed turn without published closure leaves the
story Taken. Confirm the live execution example in the authorized project.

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
