# Run Open Dough tasks with Claude Code in the cloud

**Identity:** SEED-339#run-tasks-with-claude-code-in-the-cloud

**Source:** [Run Open Dough tasks with Claude Code in the cloud](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-with-claude-code-in-the-cloud)

## Goal and scope

Start and reopen hosted Claude Code work from its story. Apply one rule
across every Dashboard cloud session, including existing Codex Cloud.
Work stays on a story branch until the hosted workflow integrates the
finished result into `origin/main`. Here `main` means the project's
configured integration branch. Keep local mode choices and terminal access.

Use a connected project with published skills, GitHub access and the
[story's examples and exclusions](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-with-claude-code-in-the-cloud).
No new provider beyond Claude, migration of existing claims, general
branch manager or change to local defaults.

## Current decisions

- This plan uses Story Branch Mode. Cloud execution always selects
  `--mode story-branch` in the installed start. Reuse
  [plan mode resolution](../../../Distribution/src/skills/dough-execute-plan/scripts/plan-execution-mode.mjs).
  Accept a Ready, unblocked plan with a branch decision or no mode.
  Refuse explicit trunk, conflicting decisions and direct or stale requests
  to bypass the branch. The current reader returns undefined for both
  silence and contradictory decisions. Preserve that distinction for cloud
  callers without changing the local default.
- Reuse the Board's [shared eligibility](../../../dashboard/src/cloudStory.ts),
  [fresh admission](../../../dashboard/server/cloudLaunchAdmission.ts),
  launch records and [cloud dispatch](../../../dashboard/server/launchRun.ts).
  Bind the verified repository, integration ref, SHA, story, workflow and
  launch identity in one hosted start input consumed by the installed
  commands. Check installed capability in the **published** tree. A host
  must distinguish a hosted invocation even with missing arguments. Require
  a reliable host signal or enforced entry point in slice 1. Never fall
  through to ordinary local start or substitute the current tip for a lost pin.
- Enforce the pin at the assignment publication boundary. The accepted
  Preparing or Take commit must have the requested SHA as its parent.
  Refetch the explicit target even on narrow clones. Reconcile an unknown
  push by exact assignment identity before retry. Never rebase a fresh
  claim over a moved pin. After acceptance use the recorded assignment and
  normal integration rules, since the claim itself advances `main`.
- Reuse the [Review repository](../../../dashboard/server/reviewRepositoryStorage.ts)
  as the source of the exact published commit. Construct a disposable
  single-target checkout for submission. Prove its contents **before**
  launching the CLI. Prefer GitHub cloning. The same published-only
  boundary applies when the provider bundles files. No upload detection
  after the fact can substitute for isolation.
- Follow [Story Branch integration](../../../Distribution/src/skills/dough-story-wrap-up/references/story-branch-integration.md)
  for execution and [preparation landing](../../../Distribution/src/skills/dough-story-refinement/references/preparation-journey.md#land-at-the-end-of-preparation)
  for refinement. The assignment on main is coordination only. Keep
  implementation and draft changes off main until the final landing.
  Start authorizes that integration after the normal checks. No early
  landing, forced update, automatic switch to trunk or bypass of protections.
- Under [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  the machine retains launch identity and Git establishes progress.
  Under [ADR 0002 `5](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
  model hosted Claude separately in `hostSession.ts` with ID, name, URL
  and cloud location. Only local Claude has `shortId` and local controls.
  Keep provider commands and session access separate from shared policy.
- Change shipped workflows under `Distribution/src/skills/` following
  [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md).
  Exercise candidate installs in fixtures, leaving managed copies alone.
  Projects without the new contract need an update before cloud launch.
- North Star guidance applies throughout. Reuse
  [one refresh](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  for published inputs. Exercise [production code directly](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  with no new support wrappers. [Act when enabled](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and use [Vitest for units and Playwright for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Keep host wording in `cloudStory.ts` and browser opening in
  `LaunchSession.tsx`. Keep the near-limit execution spec focused by
  moving its admission cases to a sibling spec if needed.

## Decisive premises

Observed 2026-12-20 in the preparation worktree at `f2059c866`, macOS,
Node 24.21.0. Earlier observations below are from the 2026-12-16 preparation
at `d03ea2bd8` with Claude Code 2.1.348.

| Premise and consumer | Observation | Remainder |
| --- | --- | --- |
| Cloud eligibility and control (5, 8) | With Ready and no blocking dependencies, `cloudExecutionEligible` returned true only for trunk, false for branch and undecided. `cloudFlags("execution")` returned `["--trunk"]`. The four `agent-launch-cloud-*.spec.ts` files passed all 9 cases. Swapping only the eligibility comparison to story-branch made the existing trunk journey time out selecting Run in Codex Cloud. Restored the comparison and reran that case successfully. | Migrate both execution specs and the controlled CLI. Keep local trunk cases. |
| Installed branch workflow (2, 3, 5) | The focused Distribution baseline below passed. Preparation began at fetched trunk despite dirty local work. The plan-mode suite observed the remote branch for an undecided plan, and the cleanup suite integrated alongside a concurrent writer. | Fresh cloud claims need a new mandatory pin and race checks. Local Git does not prove hosted permissions. |
| Safe source (4) | Earlier clean checkout from the Review repository held only main and origin/main at the pin. Borrowed objects took 13 s, copying took 50 s and 167 MB. | Speed and clean status alone do not demonstrate bundle isolation. Inspect reachable history and possible upload inputs. |
| Claude session access (6–7) | Earlier PTY attach refused this account. Local observation of an unlisted session returned unavailable. The default local effort was medium, refused by cloud admission. | Keep hosted sessions out of local operations and observations. |
| Native launch, guarded start and integration (1, 5–8) | `claude --help` on 2.1.353 exposes `--cloud`. Codex 0.179.0 accepted `codex exec --cloud --json --help`. [Prior trials](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#native-evidence) cover Codex branch publication and Claude documentation only. | Slice 1 needs account access and paid usage. Neither prior trial proves a complete hosted merge. |

## Ordered slices

### 1. Establish unattended branch delivery on each host

Type: Behavior
Status: done

Feasibility on fresh clones of the private `terryyin/open-dough-cloud-probe`
with its installed 0.3.122 workflows. Terry approved on 2026-12-20 the Claude
GitHub App, about 9 hosted sessions for 1, 5, 7 and 8, and setup pushes,
merges to `main` and branch deletions in that project only. Four sessions
are spent.

**Observed 2026-12-20**, Claude Code 2.1.353 and Codex 0.179.0, confirmed by
independent fetches:

| Trial | Result |
| --- | --- |
| [Claude Refinement](https://claude.ai/code/session_01WcuQCCCP82EvFCJZHhyfVK), SEED-005, pin `ffae417` | One announcement `c771ba7` on the pin, then plan and release together in `616a4b1`. |
| [Claude Execution](https://claude.ai/code/session_01WcuQCCJL47nrewu1sgAML8), SEED-003, pin `c771ba7` | One Take `0515abd`, increment and closure on the branch only (tip `db451c1`), automatic merge `bf9f1b1`. |
| Codex Execution, thread `6b275de7`, SEED-001, pin `0515abd` | Main had moved to `071da30`. Stopped with no push. |
| Codex Execution, thread `6b275e5b`, SEED-001, pin `071da30` | One Take `bac2df9`, then stopped because it sat off the pin. Resumed by thread ID on the same Take: branch tip `149e926`, automatic merge `e471e8a`. |

- **The pin needs enforcement.** Both Execution Takes landed on a newer
  revision (`616a4b1`, `bf9f1b1`) after the agent had verified the pin. The
  installed start refetches and builds on the new tip.
- **Host signal.** Hosted Claude sets `CLAUDE_CODE_REMOTE=true`. Hosted Codex
  sets `CODEX_CAAS_SESSION_ID` and `CODEX_ENVIRONMENT_ID`, names absent from
  the local Codex binary. `CODEX_CI`, `CODEX_SESSION_ID` and `CODEX_THREAD_ID`
  are also in the local binary and identify nothing.
- **Claude submission.** Without a terminal `claude --cloud` exits 1 with
  "requires an interactive terminal". In a PTY it prints `Created cloud
  session: <title>`, `View: https://claude.ai/code/session_<id>?from=cli&m=0`
  and a `--teleport` line, then exits 0 after about 6 s. Each new folder first
  shows "Trust this folder?" with **No, exit** selected. Declining exits 1 and
  creates nothing. Default permissions never waited.
- **Source.** Both hosts cloned from GitHub in full with no bundle. Codex
  tracks only `main`, so its publisher could not find the pushed branch commit
  until that branch was fetched explicitly. Claude starts on a
  `claude/<title>-<suffix>` branch that exists only in its clone.
- **Cleanup.** Codex deleted its remote branch. Claude's deletion got HTTP
  403. The installed `worktree-retirement.mjs` later removed it from another
  clone with `main` unchanged.
- **CI and credit.** The project's own check ran on branches and `main` on
  both hosts. Hosted Claude's Git committer is `Claude <noreply@anthropic.com>`,
  so its commits credit that identity as the developer.

The probe's `check-published.mjs` now accepts story branches. SEED-005 is
left queued and Ready there. Later native runs need their own new stories.

### 2. Bind cloud Refinement to the published revision

Type: Behavior
Status: done

Extend [preparation start](../../../Distribution/src/skills/dough-story-refinement/scripts/preparation-assignment.mjs)
with the shared hosted input. Verify repository, target, story, queued
membership and exact fetched revision before a new announcement. Start
on an owned preparation branch. Emit requested and observed revisions
or the precise missing input. Keep a continued assignment identifiable
after its own announcement.

Proof through the real installed command against a disposable Git origin
beside `preparation-assignment-remote-base.test.mjs`. Verify the announcement
parent, one Preparing, unpublished draft and combined landing and release.
Omit the pin, lie in the prompt, change the repository or advance origin
between fetch and push. Each refusal leaves no new assignment or branch
on origin. Preserve the other writer's commit. Cover continuation after
an uncertain push and ordinary local preparation.

**Delivered.** One input, `--hosted-start '<JSON>'`, owned by
`hosted-start.mjs`: version, repository, target, revision, identity, workflow
and launch. Slice 5 adds its builder there. A hosted process without it may
only continue the assignment its workspace holds. Stops are
`hosted-start-refused` and `hosted-revision-moved`, and the announcement
carries a `Hosted-Launch` trailer. Proof is in
`preparation-assignment-hosted.test.mjs` and
`preparation-assignment-hosted-race.test.mjs`. `--one-shot` publishes no
assignment and takes no pin. Specs that start work fail when the suite itself
runs in a hosted session.

### 3. Bind the hosted Take to one story branch

Type: Behavior
Status: done

Apply the same guard to [execution start](../../../Distribution/src/skills/dough-execute-plan/scripts/execution-start.mjs).
Require the eligible published story and branch mode before claiming.
Publish exactly one Take on the pin and create its named remote branch
at the Take. A lost response recovers the same claim and branch.

Proof beside `workspace-publication-startup-plan-mode.test.mjs` and
`workspace-publication-startup-race.test.mjs`. Inspect refs, parent,
profile mode and branch through an independent fetch. Exercise missing
and wrong SHA, moving target on retry, wrong story, incompatible mode and
the hosted command with its cloud arguments stripped. None may take work
or silently become a local start. Keep explicit local trunk working.

**Delivered.** `execution-hosted-start.mjs` adapts the shared input for
execution. A hosted start refuses explicit trunk, a plan that decides trunk
or contradicts itself, `--admit`, and a branch name already on origin. It
never replays onto a moved target. Not Ready and blocked stories keep
`source-refused`. `planModeDecisions` lists every mode a plan decides, for
slice 5's browser and admission rules. Publication, closure, retirement and
freshness now fetch their exact target, so a clone tracking only `main` can
deliver its story branch. `preparation-one-shot-recheck.mjs` still runs a
plain fetch. Slice 5's builder would take `hosted-start.mjs` past the file
limit, so split it there. Proof is in the three
`workspace-publication-startup-hosted*.test.mjs` specs.

**Open on local proof.** At machine load 17 and above, several Dashboard
backend specs passed their 5 s limit, among them
`isolated-start-before-establishment.spec.ts` and
`intent-ci-status-story-branch.spec.ts`. At load 8 to 10 the previous commit
and this slice each passed all 165 cases twice, in equal time. The previous
commit was not run at the higher load. Settled in CI: this branch at
`5abaa48ef` passed 2467 backend cases in 250 s, main at `87d4564ed` passed
2435 in 331 s, and both named specs passed in each.

### 4. Submit only the published project

Type: Behavior
Status: done

Run Codex submission from the disposable checkout described above. Reuse
that source for Claude in 6 and 8. Pin HEAD and the target ref, restrict
history to the target's reachable commits and use the verified GitHub
origin. Avoid references back to the developer checkout. If using
borrowed objects, verify that the provider cannot include unrelated
objects, otherwise copy only reachable objects. Remove the temporary
checkout after the submitting client releases it, including refusal,
abort and Dashboard shutdown. Keep a connected Codex client usable.

Proof in `agent-launch-cloud-codex.spec.ts` with the controlled CLI and
a real Git bundle of all submission refs. Plant unique markers in another local branch, an
unpushed commit, staged and unstaged edits and an untracked file. Inspect
the actual submission directory and unpack the bundle in isolation.
Compare its tree, refs and history with the published pin. Confirm the
markers are absent and the developer checkout and index unchanged. Make
isolation fail and observe zero submissions. Verify cleanup on each exit.
A run from the developer checkout must fail this proof.

**Delivered.** `submissionCheckout.ts` copies the pin's reachable objects
from the Review repository into a new temporary folder.
`submissionContents.ts` verifies it before a client starts, and the folder
stays until that client closes. `launchRun.ts` builds it before the 30 s
launch wait, with a 120 s limit. This project took 7.8 s. Hosts receive it
as the last `launch` argument. Claude asks "Trust this folder?" for each new
path, with "No, exit" selected. Trust is kept per path and survives a rebuilt
folder (observed 2026-12-20), so slice 6 uses one fixed path per project that
the developer trusts once. The Dashboard never answers that prompt. A killed
Dashboard leaves its folder in the temporary directory.

### 5. Replace Codex Cloud trunk delivery with branch integration

Type: Behavior
Status: done

Apply the shared rule to Board visibility, preview, fresh server admission
and submitted instructions. Remove the automatic `--trunk` and trunk-only
messages. Reject contradictory requests before invoking a host. Keep
readiness, blocking dependencies, installed workflow, base CI and default
settings checks. Name the permitted publications and automatic merge in
Start. Supply the guarded input from 2–3 to both workflows, with no local
claim, workspace or loopback reporter. Preserve the Codex terminal.

Proof in the two `agent-launch-cloud-execution-*.spec.ts` journeys and
`cloudCodex.ts`. Replace the trunk-only fixture and argument parsing with
a real installed candidate start in a separate clone using the submitted
input. Cover explicit and default branch mode, a plan switched to trunk
after opening, a forged request, missing installed support, withdrawn
readiness and blocking dependencies. Keep the independent local
`trunkDecidedRepository` cases. For any Codex input-approval journey
(including [plan 1012](../../slice-plans/1012-show-when-codex-cloud-needs-input/PLAN.md)),
use a Ready Story Branch example under this policy.

Observe the Take, then an increment and closure on the branch with main
still Taken. Reopen before integration. Drive actual wrap-up integration
with a concurrent main commit. Verify both tips in main, accepted CI
evidence and Recently done after reload. Refuse the merge once and check
branch retention, no false Done and no second Take on recovery. An
accepted merge followed by refused cleanup must not cause another merge.
Run the native Codex Board execution in the probe project. Inspect the
same refs and terminal independently. Exercise a stale pin on the hosted
command and confirm no Take, including on retry.

**Delivered.** `cloudInstruction.ts` writes the instruction for every cloud
host and `hosted-start-input.mjs` builds its `--hosted-start` argument. The
launch identity is the Dashboard's attempt ID. `publishedHostedStart.ts`
checks the pinned tree, so each project needs an Open Dough update before its
next cloud start. Hosts receive `{ checkout, instruction }`. `pinCloudRequest`
still admits only Codex and `cloudEffects` names it, both for slice 6.

**Observed natively 2026-12-20** in the probe, with the candidate installed at
`d483076` and confirmed from a fresh clone:

- The Board started SEED-005 in thread `6b277a57` from a published-only
  folder. One Take `463c66a` sits on the pin. Increment and closure stayed on
  `story/seed-005-find-quiet-desks` until `main` fast-forwarded to `10074e4`.
  The session deleted its branch, the folder was removed, and Recently done
  reopened the thread's terminal.
- In thread `6b277955` the pin `d5f3040` was refused as
  `hosted-revision-moved`, and the same command without its input as
  `hosted-start-refused`. No branch, worktree or Take remained.

Six hosted sessions are spent. SEED-006 and SEED-007 are queued, unrefined,
for slices 7 and 8.

### 6. Start Claude Code cloud Refinement from a queued story

Type: Behavior
Status: done

Use shared admission, submission checkout, guarded preparation and launch
recording. Implement Claude CLI handling in `dashboard/server/hosts/claude/cloud.ts`
from slice 1's observations. Record confirmed hosted identity and a
validated claude.ai session URL. Exclude hosted sessions from local
listing, attach, rename, stop and removal. Their done mark is local only
(slice 8 repair). Leave the
local effort default intact. Do not add model or permission flags without
native evidence.

Proof in `e2e/launches/agent-launch-cloud-claude.spec.ts` with a controlled
CLI at the actual process boundary. Inspect the published-only input
including an allowed bundle, skill, story and pin. No local path, effort,
model or loopback address travels with it. Check one submission, clean
removal and no local assignment. Drive the installed Refinement on the
hosted side and verify a single Preparing. Exercise definite refusal,
missing identity, invalid URL and timeout. Explain refusals, save no
false session and never auto-resubmit uncertain starts. Confirm local
Claude still receives medium effort.

**Delivered.** `cloudStory.ts` holds each host's cloud name and workflows.
Slice 8 adds `execution` for Claude there and its flags in
`hosts/claude/input.ts`. `fixedSubmissionFolder.ts` gives Claude one folder
per project, `~/.open-dough/dashboard/cloud-submissions/claude/<owner>/<repo>/checkout`,
held by one launch at a time. At the trust prompt the client is stopped, the
folder kept and the developer given the command to trust it. The saved
address is `session.url`, exactly `https://claude.ai/code/session_<id>`. A
restored home directory leaves an old folder refused until it is moved away.
The real `claude --cloud` has not yet run through the Board. Slice 7 observes
it.

### 7. Return to the same Claude session after time offline

Type: Behavior
Status: done

Add **Open on claude.ai** as a new-tab link in session access. Use the
saved URL in Selected story actions, the Sessions sidebar and Recently
done. No running CLI or Side panel is required. Show the hosted label
without inferring activity from silence or local Claude listings.

Proof through the Claude Refinement journey. Stop the Dashboard before
publication, land the prepared result with release, restart and reload.
Check the Backlog card's plan, cleared Preparing, link address and new
tab on each applicable surface. Intercept the destination in automated
tests. Check one submission and no local controls. Repeat from the built
Board in the probe project. Terry closes the laptop after launch and
reopens it after the run. Confirm the same conversation, the two SHAs
and publication while offline from independent Git history.

**Code delivered, native observation pending.** `sessionAccess` returns a
`web` access with the saved address, and `LaunchSession.tsx` renders its
link for every surface. An ongoing card entry has no link of its own, as
with Open terminal: Selected story actions hold it. A done story whose
hosted session still opens, Claude or Codex, offers no Follow up. The link
has not been checked at phone width or by touch. The slice stays open until
the closed-laptop run passes.

Native, 2026-12-20, built Board on `22898e5b0`: the first start of
`SEED-006#find-atlases` stopped at the folder-trust question with
`folder-not-trusted`, gave the command and submitted nothing. Its Start
returned. No hosted Claude session is recorded yet, probe main is still
`666fb35`, and the power log shows no sleep, so nothing else is proven.

Native, 2026-12-21, with Terry away and authorizing it: the coordinator
trusted the folder, then started again from the built Board on `22898e5b0`
at the moved pin `d2dbe15`. That pin was another story's fixture commit.
`claude --cloud` returned `session_01WcuQCBVSmEDCQ8m28JF4P2` in 3 s, with
one submission. The Board was stopped at 23:43:33Z, standing in for the
closed lid. With nothing local running, origin/main gained `5f74914`
(Preparing, parent `d2dbe15`, 23:43:47Z), then `5ae0ae4` (seed, plan and
release in one commit, 23:44:35Z), then session record `8f95604`. The
session reported `announced`, then `continued`, with requested and observed
revisions equal. After a rebuild and restart, the card read "Slice planned |
Ready for execution" with Preparing cleared. Selected story actions linked
to exactly `https://claude.ai/code/session_01WcuQCBVSmEDCQ8m28JF4P2`,
`_blank`, `noopener noreferrer`, and the intercepted new tab opened that
address. The card kept "Hosted session" after the refinement ended, since
nothing reports its end; slice 8's repair lets the developer mark it done.
Commits credit `Claude <noreply@anthropic.com>`.

### 8. Return to a Claude Execution merged into main

Type: Behavior
Status: done

Offer Claude cloud Execution on the same terms as Codex. Use the same
installed Take and integration path. The session opens while Taken and
from Recently done after integration, including after a Dashboard restart.

Proof in `e2e/launches/agent-launch-cloud-execution-claude.spec.ts`.
Run the guarded command in a separate clone. Observe one branch-mode
Take, branch-only progress and closure, then an automatic merge. Check
the branch tip is an ancestor of fetched main and the saved link still
opens the same session. Withhold integration to prove a finished session
cannot close the card. Refuse trunk and ineligible starts. Repeat the
successful Board journey natively with Claude and submit once with an
obsolete pin. Verify both reported SHAs and unchanged origin on rejection.
Verify the guarded start still refuses a missing pin in the actual hosted
environment, without executing an unguarded alternative. Record the
cleanup disposition separately from the merge receipt.

**Code delivered, native Board run pending.** `cloudStory.ts` no longer
lists workflows per host: every cloud runs both. `storyCommand.ts` builds
every host's command, with cloud flags in the cloud.

Native, 2026-12-21, guard trial in Claude cloud session
`session_01WcuQCCAmtMTBeWPGb4cVdr` with `CLAUDE_CODE_REMOTE=true`, running
the installed `execution-start.mjs` for `SEED-006#find-atlases` with pin
`d2dbe15` while main stood at `8f95604`. Two runs each returned
`hosted-revision-moved`, requested `d2dbe15` and observed `8f95604`. The run
without input returned `hosted-start-refused` ("missing; this claude cloud
session can start work only from its launch's hosted start input"). All
three exited 1. `git ls-remote origin` was identical before and after, and
no worktree remained.

Native, 2026-12-21, built Board on `6fa55c367`: after the Claude cloud
refinement landed, the card read "Ready for execution" but offered no Start.
The finished hosted session stayed an ongoing card entry, and nothing could
end it except deleting the record. Nothing was submitted. Repair: a hosted
Claude session offers a dashboard-local Mark as done, as a `localDone` host's
mark does. The server writes only the mark, with no native operation or
claude.ai request. Once marked, the session leaves the card and the Starts
return. Its link stays in the card's Done history and in the Sessions
sidebar's recently done sessions. Codex Cloud keeps refusing a done mark, so
a story refined there keeps its hosted session on the card until the record
is deleted. That needs its own decision: stop or archive the thread, or mark
it here only.

Native, 2026-12-21, built Board on `5abaa48ef`: Mark as done on the
finished refinement session asked for confirmation, then cleared it from the
card. The Starts returned and nothing was sent to claude.ai. The Board then
submitted Execution once, `session_01WcuQCDXv9ZCy37vwPEkhJu`, pin `8f95604`,
and was stopped from Taken until after the merge.

| UTC | origin |
| --- | --- |
| 00:26:04 | Take `706a2c1`, parent `8f95604`, publisher `claude-cloud.f441ec7e`, then `claude/seed-006-find-atlases-5jc5af` at it |
| 00:27:07 to 00:28:10 | `f4cffc9`, `79a310b` and closure `61d4290` on that branch only, `main` still `706a2c1` |
| by 00:28:48 | `main` fast-forwarded to `61d4290` after the branch check passed |
| 00:28:58 | session record `67c8c5e` |

Taken showed the branch progress as "not in trunk" with a link to this
session. After a restart, Recently done showed the story done at 08:27:55
local time, linking to the same Execution session and to the marked
refinement session. The hosted deletion of the branch was refused with HTTP
403, as slice 1 observed for Claude. The session reported it as outstanding
and did not repeat the merge. The coordinator deleted the merged branch. The
Start dialog's "deletes it" is therefore not true for Claude. Nine hosted
sessions are spent, the approved number.

## Promise ownership

| Observable result | Proof owner |
| --- | --- |
| Hosted access, source handling, unattended Git and CI | 1, candidate runs in 5, 7 and 8 |
| Missing, wrong or raced pin prevents assignment, correct parent and idempotent recovery | 2–3, 5–6, 8 |
| Only published content can travel by clone or bundle | 4, 6 |
| Branch-only work, local choices preserved, stale or direct trunk request blocked | 2–3, 5–6, 8 |
| Preparing clears with the landed plan, original conversation survives sleep | 2, 6–7 |
| Branch closure stays Taken until accepted on main, safe merge recovery | 5, 8 |
| Confirmed, refused and uncertain starts, honest access after restart | 5–8 |

## Proof and delivery

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Keep deterministic checks in CI and native host evidence separate under
[ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
Record CLI and payload versions, commands, observable refs and outcomes
here, redacting credentials. Missing native evidence stays pending.

Check `pmset -g batt`, load, memory and competing runs first. Use Bash 5
or newer and a fully awake Mac on AC power for long checks. The closed
laptop observation runs separately with no local checks or sleep inhibitor.
For 2–3 and integration in 5, extend this baseline with the new command
cases, including race and retry.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test -- Distribution/tests/skills/dough-story-refinement/preparation-assignment-remote-base.test.mjs Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-plan-mode.test.mjs Distribution/tests/skills/dough-story-wrap-up/closure-story-branch-cleanup.test.mjs
```

For 4–8 exercise the cloud journeys at each boundary. Before landing
include the directories that share the changed dialog, session entries,
admission and host contracts. Include affected Distribution command
callers and payload inventory checks when changing shipped files.

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-*.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent typecheck:distribution && caffeinate -s -i npm run --silent typecheck:dashboard
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches e2e/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:frontend -- --workers=1 frontend-tests/launches frontend-tests/sessions
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/launches backend-tests/sessions
```

## Review

Slice-plan refinement retained eight slices, separating the native
feasibility trial from the candidate guard checks. The two claim paths
have different recovery receipts. Source isolation has a separate proof
before either provider can rely on it. Refinement and execution share a
published source and a guarded assignment. They differ in how a queued
draft lands and a Taken branch closes. Each provider retains its own
submission and reopening behavior. The hosted feasibility questions in
slice 1 gate dependent changes. The preceding CLI help and Git fixtures
cannot answer them. No other unresolved slice-specific concern remains.

## Execution complete

Product advice:

- Queue the review's correction first,
  [Start a story again after its cloud start stayed unconfirmed](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#settle-an-unconfirmed-cloud-start).
- Refresh SEED-339#run-tasks-on-cursor-cloud-agents (plan 1014) before it is
  taken. It is recorded ready, but still says that cloud execution is Codex
  only and Trunk Mode only, and names the removed `cloudExecutionEligible`.
  Its Dashboard-owned landing also differs from this story's branch policy,
  where the hosted workflow integrates. That choice is the developer's.
- Decide how a finished Codex Cloud refinement leaves its card. It cannot be
  marked done, so it hides the story's Starts until its record is deleted.
  The advice is a mark kept here only, as for Claude, sharing one rule for
  browser and server.
- Hosts differ in what a hosted session may do on origin, and none reports
  its end. Treat both as facts to settle per host before adding a provider.
