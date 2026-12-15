# Start Codex Cloud work and open its terminal from the dashboard

**Identity:** SEED-339#run-open-dough-tasks-in-the-cloud

**Source:** [Start Codex Cloud work and open its terminal from the dashboard](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-open-dough-tasks-in-the-cloud)

## Goal and scope

A developer chooses Codex Cloud from Refinement or Execution, leaves the
machine and can return to that exact session through the launching
dashboard's terminal. Use a connected project, published input, default
settings and normal tracked workflows. Prove queued refinement through
landing and one ready Trunk Mode story through wrap-up. Opening a terminal
is always a deliberate action. No wait detection, new alerts, other
dashboard, advanced options or recovery from ambiguous submission here.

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
| Deliver while the local client is gone | At `dcc7e8385` the hosted publisher fetched an explicit branch, rebased and confirmed a direct push. No end-to-end skill run, CI, wrap-up or disconnect was established. Probes 1–2 own these paid, authenticated operations. |
| Proof entry points | In this worktree `npm run --silent test:e2e -- --list e2e/launches/agent-launch-preparation-codex.spec.ts e2e/launches/agent-launch-start-codex.spec.ts e2e/launches/agent-launch-codex.spec.ts --reporter=list` selected three Chromium cases on 2026-12-15. They cover local behavior only. No prior pass is claimed for cloud work. |

## Ordered slices

### 1. A hosted refinement can land without the launching computer

Type: Behavior
Status: planned

Behavior: in an authorized disposable connected project with the installed
skills and a fully specified queued story, submit the real refinement
invocation via `codex exec --cloud --json`. After acceptance disconnect
the observing client without cancelling the task. Observe from origin.

Proof: record project revision, CLI version, accepted thread, one Preparing
assignment, the published seed and plan and release with the story queued.
Check that no local filesystem or HTTP callback was needed. This is a
native probe. Stop dependent work and revise the handoff if the task
stalls, uses the wrong base or requires the local client.

### 2. A ready story can finish on the hosted machine

Type: Behavior
Status: planned

Behavior: in that isolated project with working test and CI access, submit
the real execution invocation for a small ready Trunk Mode story. Disconnect
after acceptance and observe the workflow through wrap-up.

Proof: record the hosted head, one Take, the actual focused test result,
required CI outcome, accepted changes, Done record and released assignment.
Stop and reconsider execution scope if the installed workflow cannot run
or finish with the authorized tools while disconnected. Neither probe
grants permission to run paid tasks or publish to a real product trunk.

### 3. Start cloud refinement from a queued story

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
in slice 4.

### 4. Open and reopen the original cloud terminal

Type: Behavior
Status: planned

Behavior: open the session from the story, send a follow-up, close the
terminal, reload and reopen. Use the same hosted thread each time.

Proof: through the built dashboard and terminal, observe the exact resume
target and response to input. Count one initial submission across both
opens. Repeat with the local daemon unable to read the hosted ID.
Retain local terminal behavior. In native acceptance repeat slice 1
through the dashboard and check that the terminal reaches its thread.

### 5. Start cloud execution and return to its result

Type: Behavior
Status: planned

Behavior: from a ready story choose Execution in Codex Cloud. The same
launch and terminal journey uses the execution skill and its authority.
After disconnect the returning developer can open the original thread
and see the published outcome in the Board.

Proof: extend the Board journey to inspect the execution instruction and
single thread. A completed turn without published closure leaves the
story Taken. Observe the Board after actual origin closure. Repeat slice
2 from the dashboard and reopen after the launching machine returns.
Verify the terminal, Take, result and closure agree with the same story.

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Use [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
for native acceptance and retain the actual observations in the owning
slices. Use an isolated project and authorized cloud account for both
probes. Record unavailable observations as pending. Keep paid runs out of CI.

For slices 3–5 use Playwright in `e2e/launches/` beside the selected
Codex journeys. Use the existing dashboard page objects, a controlled
provider boundary and real launch persistence. Check the submitted
instruction and interactive terminal independently of fixture setup.
Show the new assertion fails when the cloud choice or resume ID is lost.
For the new launch option, run the existing launch and session readers
including local starts and terminal reopen. Run the dashboard typecheck
on the changed contracts. Apply the [proof selection rule](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect)
to any additional affected readers.

Local gate on a fully awake Mac on AC power, verified with `pmset -g batt`.
Check competing work and load before long runs. At planning the host had
16 logical CPUs and one-minute load near 29, so use one worker and
reassess before running. The executing agent owns the verdict.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches e2e/sessions
```

## Review

No additional slice refinement needed. The two native probes isolate
different workflow prerequisites. The remaining slices each have one
observable result using the same thread identity. No remaining concern
outside the probe stop conditions. No implementation or live product
launch is authorized by this plan.
