# Return to completed Codex Cloud work after the computer sleeps

**Identity:** SEED-339#finish-codex-cloud-work-while-offline

**Source:** [Return to completed Codex Cloud work after the computer sleeps](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#finish-codex-cloud-work-while-offline)

**Status:** awaiting story refinement — not ready for slice-plan refinement or execution

## Goal and scope

After the hosted action accepts the request and publishes its assignment,
the developer can leave the computer asleep through successful delivery.
When the developer returns, the launching dashboard reopens the same
thread and shows the outcome published on origin. Assume no pending
decision and the usual authorization for landing and wrap-up.

## Evidence and handoff

The [original plan](https://github.com/terryyin/open-dough/blob/ea973b6afda43959e02b2e2e9a116ff0b184c877/.planning/slice-plans/1007-start-codex-cloud-work-and-open-its-terminal/PLAN.md)
for `SEED-339#run-open-dough-tasks-in-the-cloud` left all slices unstarted.
Keep its disconnected workflows (1–2) and return journeys (4–5) here.
The interactive story owns submission, live attachment and initial
assignment. The [hosted publication trial](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#codex-cloud-publication-trial-2026-12-15)
proved a direct push on a temporary branch. It did not exercise
disconnected delivery or CI.

Both native probes can start independently of dashboard integration.
For the return journeys use the launching dashboard's persisted thread
and the Board's published Git state. Recheck the actual launch behavior
when refining. Keep native runs out of CI and follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Ordered slices

### 1. A hosted refinement can land without the launching computer

Type: Behavior
Status: planned

Behavior: in an authorized disposable connected project with the installed
skills and a fully specified queued story, submit the real refinement
invocation via `codex exec --cloud --json`. Once accepted and
Preparing is published, disconnect the observing client without cancelling
the task. Observe from origin.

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
after acceptance and Take publication and observe the workflow through wrap-up.

Proof: record the hosted head, one Take, the actual focused test result,
required CI outcome, accepted changes, Done record and released assignment.
Stop and reconsider execution scope if the installed workflow cannot run
or finish with the authorized tools while disconnected. Neither probe
grants permission to run paid tasks or publish to a real product trunk.

### 3. Return to a landed refinement

Type: Behavior
Status: planned

Behavior: repeat the first example through the dashboard. Put the
computer to sleep once the hosted start is established. On return open
the original session from the still-queued story.

Proof: the terminal contains the result, the Board reflects published
refinement and the Preparing assignment has ended. No resubmission.

### 4. Return to a wrapped-up execution

Type: Behavior
Status: planned

Behavior: repeat the second example through the dashboard, sleeping
through delivery. On return inspect Done and open the original session.

Proof: check the same story, thread, accepted changes, CI and release.
Git closure owns Done even if the local client missed every event.
Use the real Board and terminal for both return journeys. Keep separate
controlled Playwright coverage of the published outcomes and reopening.
Reassess launch and session proof and the local gate during refinement.
Run long local checks on an awake Mac on AC power under `caffeinate -s -i`.
