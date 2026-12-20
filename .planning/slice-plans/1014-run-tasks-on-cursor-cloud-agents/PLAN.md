# Run Open Dough tasks on Cursor Cloud Agents

**Identity:** SEED-339#run-tasks-on-cursor-cloud-agents

**Source:** [Run Open Dough tasks on Cursor Cloud Agents](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-on-cursor-cloud-agents)

## Goal and scope

From the Board, start Refinement of a queued story, or Execution of a Ready
story-branch story, on a Grok Build cloud agent. The agent publishes one
story branch and does not land it. When the run has finished, the dashboard
starts the installed publication for that workflow against the branch. After
a restart the same agent opens, and the branch stays distinct from trunk.

Assume a connected project with installed skills and published input, and a
Grok Build account that can reach the repository. Exclude the story's
[deferred items](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-on-cursor-cloud-agents).
Trunk Mode is refused for this host.

## Current decisions

- PFE: extend the Codex Cloud launch path for admission, the launch record
  and hosted-session handling. Keep publication in the installed
  [history-preserving integrate](../../../.agents/skills/dough-execute-plan/references/preserve-published-history.md)
  that Dough Land and Story Branch wrap-up already run. Do not add a pull-request
  merge, and do not launch with `agent cloud send`, which pushes local changes
  onto a temporary `cursor/cloud-agent-*` branch.
- A hosted Grok session is a `cursor` session with `location: "cloud"`, the
  `bc-<uuid>`, the agent URL and no local continuation. Local Cursor sessions
  keep their continuation and are not cloud sessions. `isCloudSession`
  recognises either hosted form. Codex Cloud keeps its command, words and controls.
- Submit with `POST https://api.cursor.com/v1/agents`: the stored `bc-<uuid>`,
  `autoCreatePR` false, `workOnCurrentBranch` false, and `startingRef` set to
  the pinned revision. The hosted instruction says Story Branch Mode, names
  that revision, tells the session to publish onto the branch the platform
  pushes, and tells it to stop before land or wrap-up.
- `launchRequest.ts` is 250 lines. Do not edit it: `location: "cloud"` already
  applies to any story host. Keep new wording in `cloudStory.ts`. `StartLaunch.tsx`
  is 244 lines and `SessionEntry.tsx` is 246; a Grok label or offer that would
  push either past 250 moves into `cloudStory.ts` in the same slice.
- When a run is finished, create an owned workspace fetched at the published
  branch and start the installed integrate from there. Refinement stops at
  that accepted land and retires the workspace. Execution continues with the
  story-branch closure that wrap-up runs after integrate, from that same
  workspace. There is no cloud-VM worktree and no observer armed by that VM:
  unavailable CI coverage is reported and is not treated as success. The
  dashboard does not write a done record by any other path.
- Follow [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them):
  the launch record and run status stay on the machine; Git on origin is
  Preparing, Taken and Done. [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  makes slice 1 native acceptance, outside CI.
- North Star: admission and the branch-versus-trunk read keep using
  [one shared refresh](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  New tests follow [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises

Observed 2026-12-20 by reading this worktree and by `agent cloud` on this Mac,
unless a row says otherwise.

| Premise and consumer | Observation | Remainder |
| --- | --- | --- |
| Cloud execution is offered only for Codex and only in Trunk Mode (slices 3 and 6) | `StartLaunch.tsx` offers cloud when `host === "codex"` and the workflow is refinement or `cloudExecution`. `cloudExecutionEligible` requires `planExecutionMode(plan) === "trunk"`. `pinCloudRequest` refuses `host !== "codex"` | Those gates change in slices 3 and 6 |
| A cloud session is Codex-only (slice 2) | `isCloudSession` is `host === "codex" && location === "cloud"`. The cursor session schema requires `continuation` and has no `location` | Slice 2 |
| `agent cloud send` publishes local changes (slice 3) | `agent cloud send --help`: "Local changes are pushed on a temporary cursor/cloud-agent-* branch." | The create uses the HTTP API |
| A create with pull requests off pushes a `cursor/…` branch, opens no pull request, and leaves trunk unchanged (slices 3–6) | Not observed. The API and TypeScript SDK document those defaults. On 2026-11-28 this repo's pull requests 2 and 3, from cloud-agent branches, were merged by Terry. `agent cloud get bc-8ce5d166-fae3-48a3-9fbc-e920f91270ad` recorded no branch and no pull request | Slice 1 |

## Ordered slices

### 1. Confirm a cloud create leaves a branch and leaves trunk alone

Type: Behavior
Status: planned

Behavior: in a disposable repository Terry names and authorizes, create one
agent with the API defaults this plan will send: a new `bc-<uuid>`,
`autoCreatePR` false, `workOnCurrentBranch` false, and `startingRef` set to
a published SHA. The run reports that id and a `cursor/…` branch. That
branch is not trunk, trunk's SHA is unchanged, and no pull request is
opened. Repeat the create with the same id and receive the existing agent
rather than a second prompt.

This is a paid create. Ask Terry, before it starts, for the repository, a
branch that may receive the push, and permission to spend one run. Record
the API response's id, branch, `prUrl` and the fetched trunk SHA.

Proof: those recorded values. Stop and revisit the story if the create
opens a pull request, pushes trunk, or returns no reusable id.

### 2. Recognise a hosted Grok session without touching local Cursor sessions

Type: Structure
Status: planned

Change: let a cursor session be stored with `location: "cloud"`, its agent
id and URL, and no continuation. `isCloudSession` treats that form, and the
existing Codex cloud form, as hosted. Local cursor sessions still require
continuation. Enables slice 3. Codex cloud behavior stays as it is.

Proof: the Codex cloud launch specs stay green, and a local cursor session
still fails to parse if its continuation is removed.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-execution-codex.spec.ts e2e/launches/agent-launch-cloud-refinement-return.spec.ts e2e/launches/agent-launch-cloud-execution-return.spec.ts
```

### 3. Start cloud refinement from a queued story

Type: Behavior
Status: planned

Behavior: with Grok Build chosen, a developer selects **Run in Grok Build
cloud** and starts a queued story. The dashboard stores the `bc-<uuid>`
before trusting the response, submits one API create for the pinned
revision, and shows one hosted session. A lost response retries that id
and does not send a second prompt. A refusal shows its reason and saves
no session. The developer's checkout is unchanged.

Proof: a new `e2e/launches/agent-launch-cloud-cursor.spec.ts` with a
controlled create beside it, as the Codex cloud specs control `codex`.
Put the project checkout on another branch with an edit and an unpushed
commit. The controlled create records the id, `startingRef`,
`autoCreatePR`, `workOnCurrentBranch` and the instruction. Expect the
pinned revision, pull requests off, no local path and no loopback
address, one create, and the checkout unchanged. Cover refusal and the
repeated id.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-cursor.spec.ts
```

### 4. Reopen the run and keep its branch distinct from trunk

Type: Behavior
Status: planned

Behavior: the story offers **Open cloud agent** where a local session
offers its terminal: the Selected story actions, the Sessions sidebar and
Recently done. The link is the saved agent URL and survives a dashboard
restart. The story shows the provider branch. A finished run with nothing
new on trunk stays Preparing or Taken. The dashboard offers no terminal,
stop or pull-request merge for the session.

Proof: extend the cursor cloud journey. Restart the dashboard and reload.
Check the link's address and that the branch label is not trunk's. Publish
nothing to trunk. With the hosted session sent to the local cursor
listing, the hosted label check must fail.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-cursor.spec.ts e2e/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches frontend-tests/sessions
```

### 5. Land a finished refinement through the installed publication

Type: Behavior
Status: planned

Behavior: a finished refinement run whose branch is on origin causes the
dashboard to create an owned workspace at that branch and run the installed
`history-preserving-publication.mjs integrate` onto trunk. When trunk
accepts, Preparing clears and the plan is on the Board. The dashboard
does not merge a pull request. Until the dashboard runs that integrate,
including while it is shut down, trunk is unchanged.

Proof: extend the cursor cloud journey with a controlled create that
reports finished and a fixture branch. Expect one integrate invocation
whose published tip is that branch, then the Board after trunk accepts.
A second observation of the same finished run does not integrate again.
Shut the dashboard down before the run finishes, start it after, and
expect the integrate then.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-cursor.spec.ts
```

### 6. Start story-branch execution and wrap it up the same way

Type: Behavior
Status: planned

Behavior: a Ready story-branch story offers the same cloud choice for
Execution. A Ready Trunk Mode story does not. One Take appears on the
provider branch from the hosted workflow. A finished run starts the
installed story-branch integrate from an owned workspace at that branch,
then the closure wrap-up publishes from that workspace. The story reaches
Recently done only once trunk holds that closure, and the agent still
opens. CI coverage this machine never armed is reported unavailable and
does not count as success. If the installed closure cannot publish the
done record from that workspace, stop and revisit the story rather than
writing Done another way.

Proof: a new `e2e/launches/agent-launch-cloud-execution-cursor.spec.ts`.
The controlled create takes the story on the fixture branch. Check Taken
before closure, then the wrap-up publication and Recently done. A Trunk
Mode story offers no cloud choice.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-execution-cursor.spec.ts
```

## Promise ownership

| Story promise | Slice |
| --- | --- |
| Create leaves a branch, no pull request, and an unchanged trunk | 1 natively, 3 for the submitted body |
| One run when the response is lost | 1 for the API's 409, 3 for the stored id |
| Published revision only, checkout untouched | 3 |
| Reopen after restart from Backlog, Taken and Recently done | 4, 6 |
| Provider branch distinct from trunk; finished is not landed | 4 |
| Finished refinement is landed by the installed integrate | 5 |
| Story-branch execution only; wrap-up then Recently done | 6 |
| Trunk Mode refused | 6 |
| Asleep leaves trunk unchanged until the dashboard runs | 5 |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Slice 1 is native acceptance under
[ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md) and
stays out of CI. Record an unavailable observation as pending.

Run long local checks on a fully awake Mac on AC power, checked with
`pmset -g batt`, after looking at load and competing runs.

Before landing run the directories whose journeys meet the changed dialog,
cards and publication start:

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches e2e/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches backend-tests/sessions
```

## Review

Slice-plan refinement was not needed: each slice has one outcome and one
proof loop. Slices 5 and 6 share one starter, the installed integrate from
an owned workspace at the published branch; execution adds the closure
wrap-up already sequences after that integrate.

Slice 1 bounds the unobserved create. A pull request, a trunk push, or a
missing id there changes the plan before slices 3–6. Slice 6 stops if the
installed closure cannot publish Done from the workspace the dashboard
created. No other slice-specific concern was identified.
