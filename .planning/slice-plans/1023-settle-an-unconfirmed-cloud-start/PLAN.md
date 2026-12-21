# Start a story again after its cloud start stayed unconfirmed

**Identity:** SEED-339#settle-an-unconfirmed-cloud-start

**Source:** [Start a story again after its cloud start stayed unconfirmed](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#settle-an-unconfirmed-cloud-start).
Provenance: the execution review of SEED-339#run-tasks-with-claude-code-in-the-cloud
(plan 1010), commits `cfb66f08b..5abaa48ef`.

## Goal and scope

A developer whose cloud start stayed unconfirmed can say that no session
exists and start the story again, and Start says what each cloud will do.
The [story](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#settle-an-unconfirmed-cloud-start)
holds the scope and key examples.

Preserve: no automatic resubmission, no claim that a session does not exist,
the hosted start pin, local starts' Recheck and Continue, and all existing
records.

## Findings

Each was rechecked at `5abaa48ef`.

1. **An unconfirmed cloud start locks its story.** Continue on a cloud start
   always answers `uncertain` (`dashboard/server/launchPreAcceptance.ts`,
   `preContinuationAnswer`). Recheck always answers `unresolved`
   (`dashboard/server/launchVerification.ts`). An `uncertain` outcome keeps
   needing reconciliation (`dashboard/src/launchAttemptSelection.ts`), and
   `dashboard/server/launchAttemptConflicts.ts` then refuses every new start
   of the story. No action dismisses it. The advice shown for Claude is
   `claude agents`, which never lists a hosted session, and says that
   continuing starts the session again, which it does not.
2. **Start promises what a host does not do.** `cloudWords` in
   `dashboard/src/cloudStory.ts` says that the cloud merges the branch "and
   deletes it". Claude's cloud answered the deletion with HTTP 403 in both
   native executions. The refinement text names neither the branch nor the
   target. `dashboard/server/cloudInstruction.ts` leaves the session record
   out of the refinement's authority, although refinement publishes one.
3. **Open Dough's tests fail inside a hosted session.** The start commands
   read `CLAUDE_CODE_REMOTE`, `CODEX_CAAS_SESSION_ID` and
   `CODEX_ENVIRONMENT_ID`. The test environment does not clear them, so an
   ordinary start spec is refused as a hosted start without input.
4. **Browser cases repeat cheaper proof.** See slice 4.

## Current decisions

| Premise | Observation, 2026-12-21 at `5abaa48ef` | Consequence |
| --- | --- | --- |
| An uncertain cloud start refuses later starts (1) | A scratch backend spec settled a Claude cloud execution as `uncertain` through the real acceptance, then asked for execution and refinement. Both answered `already-starting`, "Recheck or continue it from Startup recovery". | Settle the attempt itself; do not loosen the conflict rule. |
| The hosted signal breaks ordinary start specs (3) | `npm run --silent test -- Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-plan-mode.test.mjs` exits 0. With `CLAUDE_CODE_REMOTE=true` it exits 1 with `hosted-start-refused`. | Clear the signals in the test environment, not in the specs. |
| A wrong confirmation is harmless on origin (1) | Claude cloud session `session_01WcuQCCAmtMTBeWPGb4cVdr` offered a moved pin twice and got `hosted-revision-moved` with no ref created. | The pin protects the assignment. The confirmation must still say that a second session costs usage. |

- Finding 1 is settled by the developer's confirmation only. Elapsed time, a
  local listing and the client's exit settle nothing.
- What a host does with its merged branch is a fact of the `clouds` table.

## Ordered slices

### 1. Start again after confirming that no cloud session started

Type: Behavior
Status: done

Behavior: a cloud start is unconfirmed, or was cut off by a stopped Dashboard
→ the developer confirms **No session started** in Startup recovery → the
attempt settles as failed with that reason, the story's Starts return, and
nothing is submitted. Until then the start stays blocked. For a cloud start
this replaces Continue, and the advice names where that host lists its cloud
sessions and warns that a second session costs usage. Local starts are
unchanged.

Proof: a backend spec through the real acceptance shows the refusal, the
confirmation and the accepted next start with one submission each, for an
`uncertain` and an unfinished attempt. A frontend spec shows the advice and
the action for Claude and Codex, and Continue for a local start. Extend one
existing cloud journey only if neither can observe the returned Start.

Accepted proof: `backend-tests/launches/cloud-start-no-session.spec.ts`
(refusal, confirmation, one submission each, a recorded session kept, four
refusals) and `frontend-tests/launches/cloud-startup-recovery.spec.ts` (advice,
action, returned Starts). Recheck stays for a cloud start because it can settle
a session this machine recorded. No browser journey was needed.

### 2. Read what each cloud will do before Start

Type: Behavior
Status: done

Behavior: the developer chooses a cloud → for Execution, Claude's text says
that the merged branch stays on origin to be deleted by the developer, and
Codex's says that it is deleted; for Refinement, both name the preparation
branch and the target → the submitted refinement instruction authorizes the
session record it publishes.

Proof: `dashboard/frontend-tests/launches/launch-cloud-choice.spec.ts` for
each host and workflow, and the backend `cloud-instruction` spec.

Accepted proof: both named specs. The preparation branch is never pushed, so
the text says that it stays in the hosted checkout. The `clouds` table now
requires each host's `mergedBranch`.

### 3. Run Open Dough's tests inside a hosted session

Type: Behavior
Status: done

Behavior: a hosted session's environment → the ordinary test commands → the
same verdict as on a developer's machine. The hosted specs still set their
own signals.

Proof: the second premise's command exits 0 with each of the three signals
set, as do one Dashboard backend launch spec and one e2e launch spec that
start work. Remove the clearing and see the first fail.

Accepted proof: before the change the shell, backend and e2e specs failed with
`hosted-start-refused` under `CLAUDE_CODE_REMOTE`; after it all three pass with
each signal. `test-runner-ci-environment.sh` and `dashboard-cloud-host.sh` fail
without the clearing and keep it.

### 4. Prove cloud refusals once, at the cheapest boundary

Type: Structure
Status: done

Proof: focused runs of the surviving specs. Internal change, an owned
retrospective correction:

- Remove "Start is refused once the published plan has switched to Trunk
  Mode" from `e2e/launches/agent-launch-cloud-execution-codex.spec.ts`. The
  Claude journey and `cloud-launch-admission.spec.ts` survive. Saves one e2e
  case.
- Move "A folder Claude Code does not trust yet…" out of
  `e2e/launches/agent-launch-cloud-claude.spec.ts`. First add the command, the
  "Yes, I trust this folder" words and the absent session to "a folder left
  for trusting is replaced…" in `cloud-claude-folder.spec.ts`.
- Keep one copy of the local Done wording for
  `e2e/launches/agent-launch-cloud-claude-return.spec.ts` and
  `e2e/sessions/agent-session-cursor-done.spec.ts`, in
  `dashboard/test-support/sessionEntryParts.ts`.

Accepted proof: the 75 backend `cloud-` cases and the 15 surviving browser
cases. Scratch breaks of the words, the command and the kept session each fail
the extended folder case. Refactor pass skipped: only the subject specs and one
shared constant changed.

## Execution complete

Product advice: no change. All four findings are settled. A sibling story that
adds a cloud host must state its `sessions` and `mergedBranch` in the `clouds`
table.

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Run long macOS checks from a fully awake machine on AC power under
`caffeinate -s -i`. No hosted session is needed.

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- backend-tests/launches
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- frontend-tests/launches
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- e2e/launches/agent-launch-cloud- e2e/sessions/agent-session-cursor-done
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent typecheck:dashboard
```
