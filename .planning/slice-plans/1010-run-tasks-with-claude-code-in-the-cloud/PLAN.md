# Run Open Dough tasks with Claude Code in the cloud

**Identity:** SEED-339#run-tasks-with-claude-code-in-the-cloud

**Source:** [Run Open Dough tasks with Claude Code in the cloud](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-with-claude-code-in-the-cloud)

## Goal and scope

From a queued story start Refinement, or from a Ready Trunk Mode story
start Execution, in a hosted Claude Code session. After time offline, open
that session on claude.ai from the story. The session works from the
requested published revision or stops without an assignment.

Assume a connected project with installed skills and published input, and a
claude.ai account with access to the repository. Exclude the story's
[deferred items](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-with-claude-code-in-the-cloud).

## Current decisions

- PFE: extend the Codex Cloud path.
  [Admission](../../../dashboard/server/cloudLaunchAdmission.ts) already
  verifies the story, plan, dependencies and base CI at a fresh origin
  revision and pins `cloudRevision`. The
  [launch run](../../../dashboard/server/launchRun.ts) skips the local claim
  and reporting for a cloud request. Reuse `location: "cloud"`, the launch
  store and the Board's cards. Only submission and reopening differ.
- A hosted Claude session is its own form of `ClaudeSession` in
  `dashboard/src/hostSession.ts`: location, session ID, name and claude.ai
  URL, with no `shortId`. Local Claude operations take the local form, so
  `attach`, `stop`, `rm` and rename cannot receive a hosted one.
- Put submission in a new `dashboard/server/hosts/claude/cloud.ts`.
- Submit from a temporary checkout built from the dashboard's
  [Review repository](../../../dashboard/server/reviewRepositoryStorage.ts):
  its objects borrowed through `objects/info/alternates`, the target branch
  at `cloudRevision`, and the GitHub origin. It has no local branches or
  edits to send. Remove it when the CLI exits.
- The hosted instruction keeps the existing check against the fetched target
  and adds that the session first states the requested and fetched revisions.
- Opening is a link to the saved URL in a new tab, beside `terminal` and
  `final-report` in [session access](../../../dashboard/src/sessionAccess.ts).
  It needs no Side panel and no running CLI.
- Send no model, effort or permission mode unless slice 1 shows that a
  session otherwise pauses. Local starts keep Open Dough's default effort.
- Follow [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state):
  launch records stay on the machine and Git on origin establishes progress.
  Follow [ADR 0002 §5](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  for the session model.
- North Star: admission keeps using
  [one shared refresh](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  New tests follow [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e),
  with no new test support wrappers.
- No expected edit starts over 250 lines. `launchRequest.ts` is at 250,
  `SessionEntry.tsx` at 246, `SessionsSidebarSessionEntry.tsx` at 245 and
  `StartLaunch.tsx` at 244. Keep cloud wording in `cloudStory.ts` and
  opening in `LaunchSession.tsx` so these do not grow past the limit.

## Decisive premises

Observed 2026-12-16 in this plan's preparation worktree at `d03ea2bd8`,
macOS, Node 24.21.0, Claude Code 2.1.348, unless stated.

| Premise and consumer | Observation | Remainder |
| --- | --- | --- |
| The Codex Cloud path to extend works (slices 2–5) | `npm run --silent test:e2e -- --workers=1` on the four `e2e/launches/agent-launch-cloud-*.spec.ts` files: 9 passed | None |
| A hosted session can be reopened in the embedded terminal | False. In a PTY `claude --cloud https://claude.ai/code/session_01HJKLMNOPQRSTUVWXYZ` exited 1 with "Attaching to an existing cloud session is not enabled for your account." | The plan opens the URL instead |
| Admission accepts a default Claude start (slice 3) | False today. `agentLaunchAccept.ts` gives a Claude request effort `medium` before `pinCloudRequest`, which refuses any effort and any host but Codex | Slice 3 changes both |
| A hosted session keeps an unclaimed state (slice 4) | False today. `claudeObservations` with an empty listing returned `unavailable` for an unlisted session, shown as "Session unavailable" | Slice 4 keeps hosted sessions out of the local listing |
| A published-only checkout can be built quickly (slice 3) | From the real Review repository with borrowed objects: 13 s at load 35, only `main` and `origin/main` at the pinned SHA, clean. Copying objects instead took 50 s and 167 MB | Whether the CLI accepts it: slice 1 |
| Creating a hosted session returns its ID and URL, starts from GitHub, runs unattended and can push (slices 3–5) | Not observable without a paid run. The executable contains "Created cloud session:", "View:" and "Resume with: claude --teleport". The hosted environment's skills, Git proxy and `gh` limits are documented, with links in the [seed research](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#claude-code-cloud-session-research-2026-12-16) | Slice 1 |

## Ordered slices

### 1. Confirm a hosted session starts the installed workflow on the requested revision

Type: Behavior
Status: planned

Behavior: in the private disposable project `terryyin/open-dough-cloud-probe`,
submit the installed Refinement from a published-only checkout with
`claude --cloud`. It publishes one Preparing assignment, finishes with no
one answering and stays readable at its claude.ai URL. Repeat with a Ready
Trunk Mode Execution.

This uses Claude plan usage. Before it starts Terry authorizes the runs and
connects claude.ai to the probe repository. Ask in the same request for the
native runs of slices 4 and 5 and for closing the laptop in slice 4. Follow
this order and stop at the first answer that breaks the plan:

1. Without a TTY, then in a PTY if that is refused: the exact output, exit
   code, session ID and URL, and whether an untrusted folder prompts.
2. The source the CLI names: a GitHub clone of the target, with no upload.
3. In the session: the skill runs, the requested and fetched revisions are
   stated, and no permission request waits. If one does, repeat once with
   `--permission-mode acceptEdits`.
4. An independent fetch shows one assignment, then its release and result.
   For Execution also record whether the CI observation worked with the
   hosted `gh`.
5. Submit once with a requested revision that is not the target's tip. The
   session stops and origin is unchanged.

Proof: record CLI version, literal commands, output, session IDs and the
fetched commits here. Stop and revisit the story if creation returns no
session identity, an upload cannot be prevented, or a hosted session cannot
push or finish alone.

### 2. Share the hosted start between cloud hosts

Type: Structure
Status: planned

Change: move the hosted instruction's revision check, authority and
publisher ID out of `hosts/codex/cloud.ts` into a shared server module that
takes the host's name. Let `isCloudSession` recognise a cloud location on
either host. Enables slice 3. Codex Cloud keeps its exact command, words
and controls.

Proof: the four Codex Cloud specs stay green, with the dashboard typecheck.

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-execution-codex.spec.ts e2e/launches/agent-launch-cloud-refinement-return.spec.ts e2e/launches/agent-launch-cloud-execution-return.spec.ts
```

### 3. Start cloud refinement in Claude Code from a queued story

Type: Behavior
Status: planned

Behavior: with Claude Code chosen, a developer selects **Run in Claude Code
cloud** and starts a queued story. The story shows one hosted session and no
local assignment or workspace is created. A refusal shows its reason and
saves no session. An answer without a session ID is uncertain, names
claude.ai as the place to check and is not submitted again.

Proof: a new `e2e/launches/agent-launch-cloud-claude.spec.ts` with a
controlled `claude` beside it, as `cloudCodex.ts` does. Put the project
checkout on another branch with an edit and an unpushed commit. The
controlled command records its folder's refs, status, HEAD and arguments.
Expect only the target at the pinned revision, a clean tree, one submission,
the skill, story and revision in the instruction, and no local path,
loopback address, model or effort. Expect the checkout unchanged and the
temporary one removed. Submitting from the project checkout must fail the
test. Cover refusal and the missing ID. A local Claude start keeps its
`medium` effort.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-claude.spec.ts
```

### 4. Reopen the hosted session from its story

Type: Behavior
Status: planned

Behavior: the story offers **Open on claude.ai** where a local session
offers its terminal: the Selected story actions, the Sessions sidebar and
Recently done. It opens the saved session in a new tab, also after a
dashboard restart and after origin publishes the refinement unseen. The
session reads as hosted, never as working, waiting or unavailable, and the
dashboard offers no terminal, stop or done mark for it.

Proof: extend the Claude cloud journey. Restart the dashboard, publish the
preparation landing and reload. Check the Backlog card's plan and cleared
Preparing, the link's address and new tab, and one submission in total. Do
not visit claude.ai. With the hosted session sent to the local listing, the
label check must fail. Then repeat the Refinement example natively from the
built Board in the probe project, close the laptop during the run and open
the session from the story on return.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-claude.spec.ts e2e/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches frontend-tests/sessions
```

### 5. Start cloud execution in Claude Code and return to the Done story

Type: Behavior
Status: planned

Behavior: a Ready Trunk Mode story offers the same cloud choice for
Execution. One Take appears from the hosted workflow. The finished session
alone leaves the story Taken. Once origin publishes closure the story is in
Recently done and its session still opens on claude.ai.

Proof: a new `e2e/launches/agent-launch-cloud-execution-claude.spec.ts`. The
controlled command takes the story from a separate clone with the installed
start. Check Taken before closure, then publish closure and check Recently
done. A story that is not Ready or not Trunk Mode offers no cloud choice.
Repeat the Execution example natively in the probe project.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-execution-claude.spec.ts
```

## Promise ownership

| Story promise | Slice |
| --- | --- |
| Requested revision stated and checked, mismatch stops without assignment | 1 natively, 3 for the submitted instruction |
| Published content only, checkout untouched | 1 for the CLI's source, 3 |
| Work continues with the computer off | 1 unattended, 4 with the laptop closed |
| Reopen from Backlog, Taken and Recently done, and after restart | 4, 5 |
| Hosted state never guessed, Git establishes Done | 4, 5 |
| Refused and unknown starts | 3 |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Under [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
the hosted runs in slices 1, 4 and 5 are native acceptance in the disposable
project and stay out of CI. Record an unavailable observation as pending.

Run long local checks on a fully awake Mac on AC power, checked with
`pmset -g batt`, after looking at load and competing runs. The laptop-closed
observation in slice 4 is separate and runs no local checks. Before landing
run the directories whose journeys meet the changed dialog and cards:

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches e2e/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches backend-tests/sessions
```

## Review

Slice-plan refinement was not needed: each slice has one outcome and one
proof loop, and both actions share one hosted start and one way to reopen.

Slices 3–5 depend on slice 1 for the creation output, the CLI's source and
unattended progress. A failure there changes the plan before product code
is written. No other slice-specific concern was identified.
