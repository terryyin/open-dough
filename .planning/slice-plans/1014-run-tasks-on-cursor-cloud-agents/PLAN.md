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
  pushes, and tells it to stop before land or wrap-up. A `409` with
  `agent_id_conflict` is that stored id's one agent and sends no second
  prompt. The conflict body does not include the agent; GET
  `/v1/agents/{id}` recovers it.
- Read the Grok Build user API key with `readGrokBuildAPIKey()` from
  `~/.open-dough/dashboard/credentials/grok.json`. The browser receives only
  `{configured: boolean}`. The key stays out of git, prompts, and logs.
- The Board offers **Run in Grok Build cloud** for refinement. Execution
  stays refused until slice 6. The dialog says the session publishes one
  story branch, the dashboard lands it when the run finishes, and the
  session stops before land or wrap-up. It does not say the hosted session
  merges into trunk.
- Trunk through the Claude cloud launch path and the
  unconfirmed-cloud-start settlement is merged at
  `8a2b17800229d556234818ef5bfe84bef9227ce1`. Later slices extend that
  launch code. After the merge, `launchRequest.ts` is 232 lines,
  `StartLaunch.tsx` is 248, and `SessionEntry.tsx` is 250. Do not edit
  `launchRequest.ts`. A Grok label or offer that would push `StartLaunch.tsx`
  or `SessionEntry.tsx` past 250 moves into `cloudStory.ts` in the same slice.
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
| A cloud session is Codex-only (slice 2) | At the merged HEAD, `isCloudSession` is `host !== "cursor" && location === "cloud"`. The cursor session schema requires `continuation` and has no `location`. The plan's earlier `host === "codex"` row did not match that code | Slice 2 adds a cursor cloud member and treats `location === "cloud"` as hosted |
| `agent cloud send` publishes local changes (slice 3) | `agent cloud send --help`: "Local changes are pushed on a temporary cursor/cloud-agent-* branch." | The create uses the HTTP API |
| A create with pull requests off pushes a `cursor/…` branch, opens no pull request, and leaves trunk unchanged (slices 3–6) | Observed 2026-12-21 on `terryyin/open-dough-cloud-probe`: agent `bc-6934edc8-e7ce-46c4-90ab-33200a4f0225`, branch `cursor/cloud-create-probe-file-f331`, no `prUrl`, trunk SHA unchanged. Re-POST returned `409 agent_id_conflict` and left the one run. GET recovers the agent | Slices 3–6 send that body and recover a lost response with the stored id |

## Ordered slices

### 1. Confirm a cloud create leaves a branch and leaves trunk alone

Type: Behavior
Status: done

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

Observed 2026-12-21 on `terryyin/open-dough-cloud-probe`, starting ref
`67c8c5e0414e52b7e6c80f83488e9db3c4460afb`. Create `201` returned agent
`bc-6934edc8-e7ce-46c4-90ab-33200a4f0225`, run
`run-455d4592-c7a9-4c85-a505-3ab0ed5ec9fe`, `autoCreatePR` false, and
`workOnCurrentBranch` false. The finished run reported branch
`cursor/cloud-create-probe-file-f331` at
`7ee87f2a5b4fd8d0dbbb4315e043455022730d45`, with no `prUrl`. Trunk stayed
`67c8c5e0414e52b7e6c80f83488e9db3c4460afb`. Re-POST of the same id returned
`409 agent_id_conflict` and left that one run in place. The conflict body
does not include the agent; GET does.

### 2. Recognise a hosted Grok session without touching local Cursor sessions

Type: Structure
Status: done

Change: let a cursor session be stored with `location: "cloud"`, its agent
id and URL, and no continuation. `isCloudSession` treats that form, and the
existing Codex cloud form, as hosted. Local cursor sessions still require
continuation. A second `host: "cursor"` member means every continuation read
on `host === "cursor"` also excludes `location === "cloud"`, so a hosted
session is not resumed on this machine. Enables slice 3. Codex cloud behavior
stays as it is.

Proof: the Codex cloud launch specs stay green, and a local cursor session
still fails to parse if its continuation is removed.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-execution-codex.spec.ts e2e/launches/agent-launch-cloud-refinement-return.spec.ts e2e/launches/agent-launch-cloud-execution-return.spec.ts
```

Observed 2026-12-21. `launch-record-session-rules.spec.ts` parses a cursor cloud session with `bc-6934edc8-e7ce-46c4-90ab-33200a4f0225` and `https://cursor.com/agents/bc-6934edc8-e7ce-46c4-90ab-33200a4f0225`, with no continuation. `isCloudSession` is true for that session and for a Codex cloud session, and false for a local cursor session. Removing continuation makes the local session fail to parse. The four Codex cloud launch specs passed, 7 tests. `isCursorRunnerSession` in `hostSession.ts` is the local-cursor continuation check.

### 3. Start cloud refinement from a queued story

Type: Behavior
Status: done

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

Observed 2026-12-21. `agent-launch-cloud-cursor.spec.ts` passed, 3 tests, on a Codex installation layout so Cursor's `.agents` skills establish the start. The controlled create sent one POST with `autoCreatePR` false, `workOnCurrentBranch` false, and `startingRef` set to the pinned revision. The instruction named Story Branch Mode and that revision, and contained no local path or loopback address. A refusal saved no session. A dropped response was recovered by GET of the same id and sent no second POST. The project checkout stayed on its unpushed branch with its uncommitted edit, and the published trunk SHA stayed at the base.

### 4. Reopen the run and keep its branch distinct from trunk

Type: Behavior
Status: done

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

Observed 2026-12-21. Selected story actions, the Sessions sidebar, and a Recently done card offer **Open cloud agent** at `https://cursor.com/agents/${id}`. A finished controlled create stores `cursor/provider-branch`, leaves origin `main` at the base, and keeps the story on the Backlog. After a dashboard restart the same link and branch are shown. The page offers no terminal, Stop, or pull-request merge. `runningCursorSessionsSchema` rejects the hosted session even with a held working label. The cursor cloud spec and `e2e/sessions` passed, 164 tests. Frontend launches and sessions passed, 351 tests.

### 5. Land a finished refinement through the installed publication

Type: Behavior
Status: done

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

Observed 2026-12-21. A finished refinement whose branch is on the fixture origin lands once through the installed integrate. The published tip is that branch, trunk stays at the base until the dashboard restarts onto the finished agent, and a second look does not integrate again. After trunk accepts, Preparing is clear and the plan is on the Board. The page offers no pull-request merge. The cursor cloud spec passed, 5 tests.

### 6. Start story-branch execution and wrap it up the same way

Type: Behavior
Status: done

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

Observed 2026-12-21. A Ready story-branch story offers **Run in Grok Build cloud** for execution, and the dialog says one Take, the closure wrap-up, and no pull request. A Ready Trunk Mode story offers no such checkbox. One Take is on the provider branch before closure, and Done is absent there until the dashboard restarts onto the finished agent. The installed integrate then the closure publish from that workspace. Trunk holds both, CI coverage this machine never armed is unavailable and is not success, and the story is in Recently done with **Open cloud agent** still opening the saved agent. A second look does not integrate again. The execution spec passed, 2 tests. The cloud admission and cloud-choice specs passed.

## Execution complete

Product advice: no change. The Board path matches the story: a queued refinement and a Ready story-branch execution start on a Grok Build cloud agent, Trunk Mode stays refused, and a finished run is filed through the installed integrate, then the installed closure for execution. The story's deferred cloud behavior stays deferred.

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

Slice 1 recorded the create. A pull request, a trunk push, or a
missing id would have changed the plan before slices 3–6; none happened.
Slice 6 stops if the
installed closure cannot publish Done from the workspace the dashboard
created. No other slice-specific concern was identified.

## Learnings

- A lost create response is recovered by GET of the id stored before the
  call. The `409` body is not the agent document. Slice 3 must not send a
  second prompt.
- The API-key form rules live in `dashboard/src/api-key-settings.css`.
  `project-configuration.css` keeps the system-settings page. Both stay at
  or under 250 lines.
- Landings after this Take, including
  SEED-339#run-tasks-with-claude-code-in-the-cloud and
  SEED-339#settle-an-unconfirmed-cloud-start, changed the cloud launch path
  and did not change slice 1's settings files. That trunk is merged at
  `8a2b17800229d556234818ef5bfe84bef9227ce1`.
- Slice 2 overran twice. The first attempt used 18 active minutes
  (`storyOverruns` 1) discovering that a second `host: "cursor"` member
  makes continuation reads a type error. The restart used another 18
  (`storyOverruns` 2) narrowing those reads and did not reach proof.
- Story boundary, after that second overrun: the story stays. Delivered
  value is slice 1, published: the machine key and the native create proof.
  Remaining scope is the hosted session record, then the Board start,
  reopen, land, and execution wrap-up. A separate story for the session
  schema would not be visible to the developer. The sizing reason for
  continuing is that the overrun is hidden preparation inside slice 2,
  and authored lint, including the hook typecheck, now passes on the
  parked diff. Keep that diff. The restart adds the session-rules proof,
  brings `runnerMain.ts` and `cursor-runner-replacement.spec.ts` back to
  250 lines or fewer, and runs the Codex cloud journeys. It does not
  search for further readers. Another overrun of this slice stops for
  the developer.
- Slice 3 overran once at 18.1 active minutes (`storyOverruns` 3) while
  reading, with no edit. The checkout stayed
  `aca9c59ecfeba6db08173a71cb0eb5143c9fae1d`.
- Story boundary, after that overrun: the story stays. Delivered value is
  slices 1 and 2, published: the machine key, the native create proof, and
  a hosted cursor session that is not resumed locally. Remaining scope is
  the Board start, reopen, land, and execution wrap-up. Slice 3 wrote
  nothing, so the overrun is not two user outcomes. A session-or-launch
  split would not be visible to the developer. The sizing reason for
  continuing is to implement the create and the **Run in Grok Build cloud**
  offer from the files already identified, with no further discovery pass.
  Another overrun of slice 3 stops for the developer.
- Slice 3's restart reached 35.1 active minutes (`storyOverruns` 4) and
  stops for the developer. The uncommitted create, refinement offer, and
  tests stay in the worktree. Admission of a cursor cloud refinement and
  refusal of cursor cloud execution passed, and the existing cloud-choice
  dialog spec passed. The new e2e timed out: the dialog was **Start
  refinement in GraphBuild**, and **Run in Grok Build cloud** was not in
  it. `offersCloud` also requires `establishesStart`. That check was not
  finished.
- The developer asked to try the slice again. Cursor establishes a start
  from `.agents/skills`, which the Codex installation layout provides and
  the Claude layout does not. The e2e must use that layout.
- Slice 4 overran once at 18.2 active minutes (`storyOverruns` 5) after
  writing the reopen behavior and before any proof. The checkout stayed
  `b3f816c2ec2ee2adbc7c54da72fafb889ef7529a`. The uncommitted diff keeps
  **Open cloud agent**, withholds the terminal and Stop for a cursor cloud
  session, stores `git.branches[].branch` from the confirmed agent, and
  rejects that session in `runningCursorSessionsSchema`.
- Story boundary, after that overrun: the story stays. Delivered value is
  slices 1–3, published: the machine key, the native create proof, the
  hosted session, and **Run in Grok Build cloud** for refinement. Remaining
  scope is the reopen proof, then the land and the execution wrap-up. The
  overrun is one reopen outcome with its proof unstarted, so a
  label-versus-branch split would not be visible to the developer. Keep
  the diff. The restart adds the tests and runs slice 4's two proof
  commands. It does not add a later branch poll or the installed
  integrate. Another overrun of slice 4 stops for the developer.
- Slice 4's restart reached 17.3 active minutes (`storyOverruns` 6) and
  stops for the developer. Frontend launches and sessions passed, 351
  tests. The e2e failed before restart: it looked for **Open cloud
  agent** inside the Story A card, and the link is in Selected story
  actions. The hosted-listing test was written and not run. The
  uncommitted diff stays. The clock is paused.
- The developer asked to try slice 4 again. The e2e looked for **Open cloud
  agent** in Selected story actions, not inside the story card. That
  journey passed, including the restart, with origin `main` unchanged.
  The hosted listing check passed. Post-change refactor found no second
  representation: the label, the terminal refusal, and the provider
  branch stay in `cloudStory.ts`, `hostSession.ts`, and
  `LaunchSessionNotice`. Formatting wrapped the reopen spec to 258 lines.
  The create-request filters moved into `cloudCursor.ts`, and the spec
  is 247 lines. No product edit. No edited code file exceeds 250 lines.
- Slice 4 is published at `6e3f4e273c13bef08a816ee395468e7eaa434e6c`.
- Slice 5 overran once at 15.8 active minutes (`storyOverruns` 7) after
  writing the land and before any proof. HEAD stayed
  `6e3f4e273c13bef08a816ee395468e7eaa434e6c`. The uncommitted diff keeps
  one installed integrate of a finished refinement, from an owned
  workspace at the provider branch, with no pull-request merge and no
  Done record. A second look does not integrate again.
- Story boundary, after that overrun: the story stays. Delivered value
  is slices 1–4, published. Remaining scope is this land's proof, then
  the execution wrap-up. Splitting the integrate from the shutdown
  observation would not be visible. Keep the diff. The restart runs
  slice 5's proof command. Another overrun of slice 5 stops for the
  developer. The restart proof passed, 5 tests. The agent document
  parse stays in `cloudDocument.ts` and the land in `cloudLand.ts`.
  No edited code file exceeds 250 lines.
- Slice 5 is published at `3f208b81e237a81946055463a25afe01007746de`.
- Slice 6 overran once at 16 active minutes (`storyOverruns` 8) after
  writing the execution offer and the closure. HEAD stayed
  `3f208b81e237a81946055463a25afe01007746de`. The proof ran and failed:
  the dialog correctly says “No pull request”, and the test rejected
  those words; the Trunk Mode card was read before its Ready badge was
  shown. Story boundary: the story stays. Delivered value is slices
  1–5. Remaining scope is this execution wrap-up. Keep the diff. The
  restart corrects those two observations and reruns slice 6's proof.
  Another overrun of slice 6 stops for the developer. That proof passed,
  2 tests. The cloud admission and cloud-choice specs passed. The
  closure stays in `cloudClosure.ts`. No edited code file exceeds 250
  lines.

## Execution

- Identity: SEED-339#run-tasks-on-cursor-cloud-agents
- Mode: story-branch. The plan refuses Trunk Mode for the Grok Build cloud host; this execution stays story-branch.
- Publisher: dashboard-territory.local-open-dough. Agent: Maki-chan.
- Owned workspace: `/Users/terryyin/git/open-dough/.worktrees/run-open-dough-tasks-on-cursor-cloud-agents`, branch `cursor/run-open-dough-tasks-on-cursor-cloud-agents`, created for this identity.
- Integration checkout: `/Users/terryyin/git/open-dough`.
- Remote: `origin`. Trunk target: `refs/heads/main`. Story-branch target: `refs/heads/cursor/run-open-dough-tasks-on-cursor-cloud-agents`.
- Published claim and candidate: `0b5c311aead4662b13119414f46578f26497d8de` on the story branch. Starting revision: `d95a4e0ca55b61366b006bd2f69f4a8fa15f79d5`. On 2026-12-21 the live trunk tip was `6e2b82f801d160739231e7f8308b70f1c237ae61`; the claim is not that tip. The claim changes only `.planning/**`, which `ci.yml` excludes, and GitHub started no run for it. Do not register that SHA for a completion wait.
- Replanning: existing planning authority. No `--replan` or `--no-replan`.
- Checkout setup: locked `npm ci` through `node scripts/setup-native.mjs npm`, then `npm run --silent typecheck:dashboard`, both succeeded here.
- Grok Build cloud credentials are the machine file `~/.open-dough/dashboard/credentials/grok.json`, mode `0600`. System settings reads and writes that file and returns only whether a key is configured. The key is not in git.
