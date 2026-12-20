---
id: SEED-339
status: active
planted: 2026-11-13
planted_during: Terry asked to retain the cloud launch and billing research as one epic
trigger_when: selected from the product backlog for decomposition and refinement
scope: epic
---

# SEED-339 — Run Open Dough tasks in the cloud

## Why this matters

A developer should be able to launch work, put the computer to sleep
and return to the same session. Local tasks need the computer awake.
Copying a prompt into a provider's UI leaves the developer to match the
run to the story and revision manually.

## Shared boundaries

Start from the intended published project and revision with the right
Dough skill, tools and publication authority. A hosted workspace cannot
rely on the developer's local files or the dashboard's [loopback reporting
client](../../Distribution/src/skills/dough-execute-plan/scripts/dashboard-completion.mjs).
Keep provider activity, explicit workflow reports and published outcomes
distinct. Git on origin owns assignment, progress and closure.

## Native evidence

Keep the [November provider research](https://github.com/terryyin/open-dough/blob/95b118ff9874917f199463ebb341876e3fc7cb4d/.planning/seeds/SEED-339-dashboard-cloud-agent-launches.md#provider-research-and-integration-ranking)
and [billing snapshot](https://github.com/terryyin/open-dough/blob/95b118ff9874917f199463ebb341876e3fc7cb4d/.planning/seeds/SEED-339-dashboard-cloud-agent-launches.md#subscription-and-marginal-cost)
as historical evidence. Cursor's documented run identity and Claude's
repository fallback still need native checks. [Codex CLI 0.175.0](https://learn.chatgpt.com/docs/changelog)
removed the old cloud commands. Use the December observations below
and [ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md)
to distinguish native results from assumptions.

### Codex Cloud publication trial, 2026-12-15

The existing Dough Land publisher worked in a real hosted session on
`terryyin/open-dough`. Codex CLI 0.177.3 started the task with
`codex exec --cloud --json` from the project without a custom environment.
The clean, non-shallow checkout at `dcc7e8385` included the installed
skills, Git 2.56.1, Node 24.22.3 and a configured Git identity.

- A disposable branch started one empty commit ahead of the base. In an
  isolated worktree the hosted session committed one documentation file.
  The installed [closure check](../../.agents/skills/dough-land/scripts/queued-closure-check.mjs)
  passed. The [publisher](../../.agents/skills/dough-execute-plan/scripts/execution-increment-publication.mjs)
  rebased the change, rechecked it, pushed the exact commit and verified
  acceptance without a PR, manual credentials or interactive approval.
- An independent fetch confirmed `a99aced4e74cbc79b5ef297c4f9424cc2937d60e`
  directly followed `e2234d163b531c97c7fbe5971be4c0af779682aa` and added
  only the expected file. The test branch was deleted. Both branches had
  no applicable GitHub rules. The trial never pushed to `main`.
- The hosted checkout fetched only `main` by default. The trial fetched
  the target branch explicitly. For Story Branch Mode ensure every fetch
  used for reconciliation refreshes the target, including on a retry.
  Resuming by thread ID with a read-only follow-up retained the commit.
  The cached `origin/main` was still at `dcc7e8385` after the live branch
  advanced to `5b6771c32`.

The trial established [Git access](https://help.openai.com/en/articles/20001545-using-codex-cloud)
for the publisher. [OpenAI documents continued cloud work during sleep](https://help.openai.com/en/articles/20001545-using-codex-cloud).
Connected trials verified Dashboard handoff. Browser tests cover returning
after missed publications. No live trial timed delivery during sleep.

### Attention research, 2026-12-15

[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
keeps live activity on the machine. [Dashboard servers using the same home](../../dashboard/server/launchRecordDocument.ts)
share launch records. The [published close record](../../.agents/skills/dough-execute-plan/scripts/sealed-session-record.mjs)
uses the Open Dough [launch reference](../../.agents/skills/dough-execute-plan/scripts/session-close-identity.mjs)
for a dashboard landing. It records accepted Git ranges. It carries neither
a live Codex conversation nor a pending question. [Local alerts](../../dashboard/server/sessionAlerts.ts)
observe this machine's sessions and quietly baseline existing waits on startup.

In a follow-up to the hosted trial above, a second interactive client opened the same
thread with `codex resume --cloud` and answered a test question. The
original JSON stream received the reply and turn completion. While
waiting, the stream had emitted the question as a final answer, the
interactive client showed Working and the account view reported active
with no waiting flags. The existing [local observer](../../dashboard/server/hosts/codex/sessions.ts)
reported the hosted thread unavailable. The signed-in Codex app could
read the thread history. Both clients ran on the same computer.

[Codex CLI 0.177.3](https://github.com/openai/codex/blob/rust-v0.177.3/codex-rs/exec/src/lib.rs#L1695-L1706)
also has an explicit wait path that exits to an interactive client. Prove
how to detect an unanswered workflow question, a native approval and a
reply while disconnected. Neither the last message phase nor a working
status distinguishes them reliably. [Native notifications](https://learn.chatgpt.com/docs/notifications)
are configurable. Delivery to a sleeping or second dashboard remains
unverified. [Sharing an environment](https://learn.chatgpt.com/docs/environments/cloud-environments)
does not grant access to someone else's task.

### Claude Code cloud session research, 2026-12-16

Claude Code 2.1.348 on this Mac, signed in to claude.ai on a Max plan.
No hosted session was started. Documentation is from code.claude.com.

- `claude --cloud "<task>"` [creates a hosted session](https://code.claude.com/docs/en/claude-code-on-the-web)
  from the current folder's GitHub remote and branch. It keeps running
  with the laptop closed, stays on claude.ai after its VM is reclaimed
  and counts toward plan usage with no separate VM charge. The printed
  result of a creation is undocumented.
- Reopening in a terminal is unavailable here. In a terminal
  `claude --cloud <session URL>` exited with "Attaching to an existing
  cloud session is not enabled for your account." With `-p` the same
  flag only sends a message to an existing session. `claude --teleport`
  makes a separate local copy of the conversation.
- For a GitHub repository without the Claude GitHub App, the CLI can
  upload the local repository instead, including all local branches and
  uncommitted tracked edits. No option to turn this off is documented.
  A branch missing from GitHub starts from an earlier pushed commit or
  the default branch.
- [Hosted sessions load](https://code.claude.com/docs/en/cloud-environments)
  the repository's committed skills, CLAUDE.md and hooks. Node 22 and 24
  are installed. The Git proxy does not limit which branch a push updates.
  `gh` REST calls work and `gh pr` is rejected. Accept edits runs most
  commands without asking. The default mode for a session created by the
  CLI is undocumented.

### Grok Build cloud, 2026-12-20

The dashboard host `cursor` is already shown as Grok Build. On this Mac
`agent cloud` manages cloud agents. `agent cloud send` pushes local
changes on a temporary `cursor/cloud-agent-*` branch, so a launch from
the developer's checkout would send unpublished work.

The [Cloud Agents API](https://docs.grok.com/build/agents-window/cloud-agent/api/endpoints)
is a public beta at `POST https://api.cursor.com/v1/agents`. Its
TypeScript SDK defaults `workOnCurrentBranch` to false, which pushes a
new `cursor/…` branch, and `autoCreatePR` to false. Setting
`autoCreatePR` opens a pull request when the run finishes. The create
call names no branch and merges nothing. Posting an existing
`bc-<uuid>` again returns 409.

`agent cloud list` on `terryyin/open-dough` showed two finished agents
with that older shape: `cursor/speed-slow-frontend-cases-33c5` became
[pull request 2](https://github.com/terryyin/open-dough/pull/2) and
`cursor/submit-wrapped-revived-cursor-continuation-e406` became
[pull request 3](https://github.com/terryyin/open-dough/pull/3). Terry
merged both on 2026-11-28. The newest finished agent that list
returned, `bc-8ce5d166-fae3-48a3-9fbc-e920f91270ad`, recorded no branch
and no pull request. No cloud agent was started for this check, so a
push from the VM onto trunk is unobserved.

## Order and scope reduction

Add the input indicator next, then access from another computer.
Defer in reverse order. Neither of those last two requires the other.
Cursor and Claude Code stand alone. Cursor follows Codex because its
documented run identity makes recovery easier to evaluate.

Estimates are relative. S covers one existing host workflow, M crosses
dashboard and host behavior, and L also changes how the dashboard and
installed workflow exchange evidence.

## Stories

<a id="find-cloud-sessions-and-see-which-finished"></a>

### Find cloud sessions and see which finished

**Identity:** SEED-339#find-cloud-sessions-and-see-which-finished
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1019-find-cloud-sessions-and-see-which-finished/PLAN.md","assessment":"not-ready","reasons":["The cloud execution-return proof intermittently timed out waiting for the simulated Take. Slices 5 and 7 need a stable observation of the published Take and terminal return before reassessment."],"basis":{"document":"7bfd30783b7e2bfb7942e948164a124d9f6b69e64cf331fc94afa62c1feec1b0","plan":"5986444490c522fa101383889a4bfa816b4b05c9b9a5c89565ad992757a8099c"}}
```

#### Goal

A developer returning to the Dashboard can find and reopen the Codex
Cloud Refinement or Execution they launched, even when they no longer
remember its project or story. They can tell which runs finished and how
those runs ended without opening terminals one by one.

On 20 December 2026 the Lizard Codex Cloud refinement for PR #861
[landed its plan and released Preparing](https://github.com/terryyin/lizard/commit/eef131b10a3f3650cef8349e848bd411da842b6c).
The Board showed Ready for execution while Sessions still counted the
run as active under “Hosted session”.

#### Scope

In Sessions, identify cloud runs in the mixed list and offer a cloud-only
view across projects, including retained finished runs. Identify the host,
project, story and workflow in each cloud entry. Reopen that entry's saved
conversation. Keep confirmed finishes discoverable after a Dashboard
restart within the existing Sessions history retention, and exclude those
runs from the active count.

Distinguish a confirmed successful finish, a confirmed failed finish and
an unknown outcome. Match finish evidence to the exact launch so two runs
on one story can have different outcomes. Silence, an idle thread, an exit
from the launch client, a completed turn ending in a question and a change
to the story's Board state are insufficient evidence. Keep saved runs
without exact finish evidence discoverable with an unknown outcome.
Origin governs the Board. Refinement can finish with its story in Backlog,
and only published story closure establishes Done for Execution.

This covers saved Codex Cloud Refinement and Execution launches from this
machine. Defer input alerts, access from another dashboard, launch model
and effort choices, and delivery for other providers. Native proof uses
authorized Codex Cloud usage and an isolated published project. Run long
local checks on an awake Mac on AC power.

#### Key examples

- **Find a run across projects.** With local and hosted runs from different
  projects in Sessions, select cloud-only. Identify the intended run by
  host, project, story and workflow, then open its original thread. Return
  to the mixed list and recognize the same entry by its cloud marker.
- **Return after a refinement finished.** Close the Dashboard while two
  runs on one story are open. One lands its plan, releases Preparing and
  confirms its finish. On restart that run is still findable and reopenable
  among retained finishes, with one fewer active run. The second run's
  latest turn asks a question and its outcome stays unknown. The Board
  shows the published plan on the queued story.
- **Distinguish execution outcomes.** A hosted Execution explicitly ends
  in failure and a different one publishes closure and confirms success.
  Sessions shows the two outcomes and excludes both from the active count.
  The Board shows Done only for the story with published closure.

**Priority after the Lizard trial** — Find the result first, then offer
model and effort choices. Both precede the earlier input indicator in
the backlog. Finding a finished run works independently of input alerts,
another dashboard or changes to launch settings.

**Effort hypothesis** — L until a cold read can recover an explicit
workflow outcome tied to the launch after the Dashboard has disconnected.

<a id="choose-model-and-reasoning-effort-for-cloud-sessions"></a>

### Choose model and reasoning effort for cloud sessions

**Identity:** SEED-339#choose-model-and-reasoning-effort-for-cloud-sessions
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1018-choose-model-and-reasoning-effort-for-cloud-sessions/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"358406250c380a330ecbf5e8658f81675043f7858e6d9c60bd267ad5ddabaa22","plan":"090d06a69dca1e04ebb75f534f16845f8526a6a4bed886c6ba8d0a4177113b27"}}
```

**Goal.** A developer starting Refinement or Execution on Codex Cloud can
choose how the opening work runs and see what Codex used when returning to
the session. The Lizard PR #861 launch sent no overrides. Its terminal
later showed GPT-6.3-Astra with high effort, after the choice could have
changed how the work ran.

**Scope.** Use the local Codex catalog for model and reasoning effort choices
in Cloud launches, assuming the hosted account offers the same options. For
an effort-only choice, use the effort choices already offered by the local
dialog with its model at Default. Leaving either setting at Default delegates
it independently to Cloud. Send explicit values directly to Codex when starting
tracked Refinement or eligible Execution. Preserve local launches, the hosted
eligibility rules, and default starts when catalog discovery is unavailable.

Show the requested settings and the host-confirmed opening-turn settings
on the saved session when the developer returns. Show a host-resolved default
when reported and **Unknown** for any unreported value. Explain a locally
unavailable choice and surface any reported native refusal. If Codex changes
an accepted choice without reporting the setting, the effective value remains
Unknown. Preserve the same thread on ambiguous acceptance because a second
submission risks duplicate work and assignments.

Changing settings after launch, customizing other hosted providers, and
cross-dashboard settings synchronization are deferred. This story can ship
independently of cloud session filtering, finish detection, and input alerts.

**Key examples**

- A developer selects a model and effort from the local catalog in Cloud
  Refinement. Start sends both values on one opening turn. After reopening
  the Dashboard, the same session shows the requested pair and labels any
  effective value Cloud did not report as Unknown.
- A developer starts an eligible Cloud Execution with an explicit effort and
  the model left at default. The hosted start delegates model selection to
  Codex and applies the effort. A model-only start likewise delegates effort.
- When customization is unavailable, both defaults still allow a start. On
  return, the session shows each value the host reported and labels a missing
  value **Unknown**.
- A previously offered pair has become unavailable in the local catalog or
  Codex refuses the submission. The developer sees the explanation. Reopening
  or checking the outcome of an ambiguous submission keeps the original
  session and submits no second turn.

<a id="show-when-codex-cloud-needs-input"></a>

### Show when Codex Cloud needs input on the launching dashboard

**Identity:** SEED-339#show-when-codex-cloud-needs-input
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-show-when-codex-cloud-needs-input/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"32eeea24506a2bbbfafbd549030fc716c53fc94c901c6698aac6ff96b542771a","plan":"1432d08c0f6cc2ee9700ae7472cb54260b6da3c13e7873296a0b5823b77efe12"}}
```

#### Goal

A developer who started Refinement or Execution in Codex Cloud can
spot work that needs a decision on the launching Dashboard and answer
in the right conversation without keeping a terminal open.

#### Scope

Show **Needs input** on the recorded Session entry when the workflow
is waiting for an answer or Codex requires approval. The developer can
open that thread in the Side panel, even if the story has a newer
session. Only the developer's response can give permission. Opening or
closing the terminal leaves the request alone.

Clear the indication when the request is resolved and show a later
request again. On return after a disconnect, check what is pending now.
If the Dashboard cannot tell, keep the hosted terminal accessible and
leave activity unknown. Silence, a final answer, generic activity and
published progress cannot establish whether a decision is pending.
Mistaking any of them for a request or its resolution could send the
developer to the wrong work or hide a blocked run.

This covers the launching machine's saved Codex Cloud sessions. Defer
OS notifications, access from another dashboard and other providers.
Native proof needs an authorized Codex Cloud account, usage and an
isolated project. Run long local checks on an awake Mac on AC power.

#### Key examples

- **Refinement question.** With the terminal closed, the agent stops
  to ask which audience to support. The Story card shows **Needs input**
  on that session. Open it, read the question and close it without
  answering. The indication stays. Answer and let work resume. It clears.
  A second question on the same thread brings it back.
- **Execution approval.** An older session needs permission. A newer
  session on that story is quiet. Opening the waiting entry shows the
  older thread's approval prompt. Nothing runs on opening. Decline it
  and the resolved prompt no longer counts. The story stays Taken until
  origin says otherwise.
- **Time away.** A question arrived while the Dashboard was offline.
  On return it appears if still outstanding. If the developer already
  answered in another Codex client and work resumed, it stays cleared.
  A completed explanation ending in a question mark raises no request.

**Effort hypothesis** — L, low confidence until native observation
distinguishes both kinds of request and their resolution after reconnect.

<a id="connect-to-codex-cloud-from-another-dashboard"></a>

### Connect to a Codex Cloud session from another dashboard

**Identity:** SEED-339#connect-to-codex-cloud-from-another-dashboard
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer starts work on computer A, then uses dashboard B on another
computer signed into the same Codex account and workspace. From B they
can identify the intended thread and open its terminal to read and
respond, even with A offline. If two sessions belong to the same story,
choosing one must reopen that conversation. An explicit reference to the
session is sufficient. Automatic discovery is optional.

The developer can reconnect from A later. If Codex detaches A when B
connects, A may lose live status in the meantime. Both simultaneous
access and forced detachment are unnecessary. Changing the active terminal
does not transfer the story assignment or launch another run.

This needs an accessible hosted thread and a way to identify it. It
works without the input indicator. B needs no passive monitoring, input
status or notification. Cross-account access is outside scope. Git access
alone conveys no authority over the conversation.

**Effort hypothesis** — M, medium confidence. Two clients on one machine
worked. Prove the same account can reconnect from a second machine.

<a id="run-tasks-on-cursor-cloud-agents"></a>

### Run Open Dough tasks on Cursor Cloud Agents

**Identity:** SEED-339#run-tasks-on-cursor-cloud-agents
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1014-run-tasks-on-cursor-cloud-agents/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c15e36db73aeb3a50d5b0377a4785a22bee4173cf775d01f970e9a6a83a2acb3","plan":"f2ca5dc813ea746257adfe8dc12d50f27992df7c3f1685142332730ce20d5d2c"}}
```

#### Goal

A developer starts Refinement or Execution on a Grok Build cloud agent
from the Board and can leave. On return the same run is still there,
its branch is distinct from trunk, and that branch has been landed by
the dashboard through the installed publication for the workflow.

#### Scope

Use the two story actions under Story Branch Mode only. Refinement
starts from a queued story. Execution starts from a Ready story-branch
story. The project is connected, with installed skills and the story
published on origin. The Grok Build account can reach that repository.
Local starts stay as they are. Codex Cloud stays on its own path.

- **Story branch only.** The hosted session publishes the story branch
  and stops before land or wrap-up. It does not publish onto trunk
  during the session. Trunk Mode is refused for this cloud host: the
  platform's direct push onto the starting ref would put unfinished
  work on trunk, and the developer requires Story Branch Mode only.
- **Requested revision.** The dashboard asks for the exact revision it
  verified on origin. The create starts from that revision. On a
  mismatch the session stops with no assignment.
- **Published content only.** The create sends nothing absent from
  origin. `agent cloud send` is not the launch, because it pushes
  local changes. The developer's checkout may be dirty and stays
  untouched.
- **One run.** The dashboard chooses a `bc-<uuid>` and keeps it before
  trusting the response. A lost response retries that id. A 409 is the
  same run and sends no second prompt.
- **Reopening.** The story links to the cloud agent. The link survives
  a dashboard restart and stays with the story in Backlog, Taken and
  Recently done.
- **Branch and trunk.** The branch the run reports is the story branch.
  The dashboard shows it beside what trunk has accepted. A finished
  run is not landed. Git on origin establishes Preparing, Taken and
  Done.
- **Landing.** When the run has finished and the dashboard is running,
  it starts the installed Dough Land for refinement, or Story Wrap Up
  for execution, against that published branch. It does not merge a
  pull request. While the computer is asleep, trunk stays as it was.

Deferred: the cloud VM landing itself while the computer is off, an
automatic pull request, an embedded terminal, needs-input replies,
model and effort choices, ad hoc work, stopping a hosted session from
the dashboard, sessions started outside it, and usage.

#### Key examples

- **Refinement.** Start a queued story and close the laptop. On return
  the same agent opens. While the run is unfinished, trunk does not
  hold the refinement. After the run finishes and the dashboard is
  running, Dough Land runs against the provider branch. Preparing
  clears once trunk accepts it.
- **Execution.** Start a Ready story-branch story. One Take appears on
  the provider branch. A Ready Trunk Mode story offers no cloud
  execution. After the run finishes, Story Wrap Up runs against that
  branch. The story reaches Recently done only once trunk holds the
  closure, and the agent still opens.
- **Lost response.** The create response never arrives. The next
  attempt uses the stored id, receives the existing agent, and does
  not send another prompt.
- **Local work in progress.** The checkout is on another branch with
  uncommitted edits and an unpushed commit. The hosted session starts
  from the published revision without them, and the checkout is unchanged.
- **Another revision.** Origin moved after the dialog was opened. The
  start stops with no assignment and no saved agent.
- **Asleep.** The run finishes while the laptop is off. Trunk is
  unchanged until the dashboard runs again and starts the land or
  wrap-up.

#### UI

Start offers **Run in Grok Build cloud** where Codex offers Codex Cloud,
for a queued refinement and for execution of a Ready story-branch story.
The dialog says the session publishes a story branch, that the dashboard
lands that branch when the run finishes, and that Trunk Mode is
unavailable. Where a local session offers **Open terminal**, a hosted
Grok session offers **Open cloud agent**. The story shows the provider
branch and whether trunk contains the land. Run status is local
observation and never stands in for Git.

#### Architecture

The cloud agent is a crew on a side lot. The lot number is the `cursor/…`
branch the platform assigns, and that number is the story branch. The
dashboard is the clerk who, once the crew is finished, files the lot
through the existing land or wrap-up. A finished sign on the lot is not
the building entered on the street. The analogy breaks where a clerk
would also accept a pull request as the filing: a GitHub merge carries
no Preparing, Take, session record or done catalog, so the clerk starts
the installed publication and leaves the request unmerged.

This follows
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them).
The launch record on this machine keeps the agent id, its link and the
requested revision. The run's status and branch are local observation.
Git on origin is Preparing, Taken, Done and the landed commits. The
dashboard starts the workflow; it does not become a second integrator.
[ADR 0009](../../docs/adrs/0009-git-branching-and-integration.md) is
Proposed and binds nothing.

**Effort hypothesis** — L, medium confidence. The Codex Cloud launch
path exists. The land and wrap-up trigger does not, and whether a
create with pull requests left off still opens one is unchecked until
the plan's first slice.

<a id="run-tasks-with-claude-code-in-the-cloud"></a>

### Run Open Dough tasks with Claude Code in the cloud

**Identity:** SEED-339#run-tasks-with-claude-code-in-the-cloud
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1010-run-tasks-with-claude-code-in-the-cloud/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f38a57e190c9233e8809921504e085ce91f0fc8ea7963ca4ed98f2256e355607","plan":"a553b269a932f28d6e253c093a059216846a2f9f775b27c1082771c82d86bbe9"}}
```

#### Goal

Start Refinement or Execution on the Board, switch the computer off and
return to the same Claude Code session on claude.ai. Across **all cloud
hosts**, including Codex Cloud, keep work on a story branch until it is
ready, then merge it back to `main`. The developer can verify the starting
commit and the result on origin.

#### Scope

- **Branch policy for every cloud session.** Disable Trunk Mode for hosted
  work. A queued Refinement works on its own preparation branch, then lands
  the reviewed story and plan together with the Preparing release on
  `origin/main`. It leaves the story queued. A Ready, unblocked planned
  Execution uses Story Branch Mode, including when the plan leaves the mode
  open. A plan requiring Trunk Mode needs revision before cloud execution.
  Refuse conflicting requests even if the dialog is stale. Local workflows
  keep their mode choices.
- **Publication.** Preparing and Take are coordination records on `main`.
  One Take identifies the remote story branch. Publish execution increments
  and closure there. On success the hosted workflow automatically merges
  the completed branch into freshly fetched `main` under the project's
  checks and branch protections. Only closure accepted on `main` establishes
  Done. Preserve the branch and report a blocked merge so it can resume.
  Reopening a session never changes its assignment or starts new work.
- **Verified start.** Bind the repository, target, story and exact published
  commit checked by the Board to the installed start command. Before
  publishing Preparing or Take it must enforce the match against a fresh
  fetch, including if origin moves during the start. Report the requested
  and fetched commits in the session. Missing or incompatible verification
  support, missing input or a mismatch stops the start without an assignment.
  A prompt or agent's statement alone is insufficient.
- **Published content only.** Prefer cloning from GitHub. A fallback upload
  is acceptable only from an isolated checkout limited to the verified
  published revision and its reachable history. Exclude other branches,
  unpublished commits, local edits and untracked files. If isolation cannot
  be established, stop before submitting anything. Leave the developer's
  checkout untouched.
- **Claude access.** Use default settings, a connected project with the
  installed workflows and a Claude account with repository access. The
  saved link opens the same session on claude.ai on any signed-in device.
  It survives Board restarts and remains available in Backlog, Taken and
  Recently done. Show hosted status without guessing activity from silence.
- **Failed starts.** Explain a refusal and save no session. For an unknown
  result direct the developer to check claude.ai and never retry automatically.

Native proof needs authorized usage on both hosts and a disposable project.
Run long local checks on an awake Mac on AC power, separately from the
laptop-closed observation.

Deferred for Claude are an embedded terminal, input alerts, model and
effort controls, ad hoc launches, recovery of an unknown start, Dashboard
stop controls and sessions started elsewhere. This story changes the
existing Codex Cloud path and adds Claude. The same branch policy applies
to future providers without adding another provider here.

#### Key examples

- **Refinement while offline.** Start a queued story and close the laptop.
  A single Preparing announcement is visible. Drafts stay on the branch.
  Return to the refined Backlog card with the plan landed, Preparing cleared
  and the original conversation available.
- **Execution.** A Ready story starts on either host. An independent fetch
  finds one Take on `main`, then the change and closure only on the named
  branch. Even a finished session leaves the card Taken at this point.
  After automatic integration, `main` contains the branch tip and the story
  appears in Recently done. A concurrent unrelated change survives.
- **Blocked merge.** A conflict or refused push leaves the story Taken and
  its branch available. Resume the merge without a second Take. A cleanup
  failure after acceptance does not undo the merge.
- **Changed instructions.** The plan switches to Trunk Mode while Start is
  open. The Board refuses the cloud start. A direct hosted request for
  Trunk Mode also fails. A local Trunk Mode start remains available.
- **Wrong revision.** Origin advances before assignment. The command reports
  both revisions, publishes no assignment or work branch and leaves the
  story queued. A missing pin also stops, even if the prompt says it matched.
- **Local work in progress.** With edits, an untracked file and an unpushed
  commit on another branch, neither a clone nor an allowed upload carries
  them. An unsafe submission source never reaches the CLI.

#### UI

Offer **Run in Claude Code cloud** alongside the existing Codex Cloud
choice for the selected host. Before Start name the usage, branch, permitted
assignment and final integration into `main`. For Claude, explain browser
access and offer **Open on claude.ai** wherever a local terminal would
appear. Keep Codex's existing terminal.

#### Architecture

The Dashboard records the launch and requested revision locally. The
installed workflow enforces the start and owns publication. Origin supplies
the assignment, branch progress and accepted result under
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state).

#### Alternatives considered

- **`--teleport` in the embedded terminal** opens a copy whose replies
  never reach the hosted session.
- **[Prefilled claude.ai links](https://code.claude.com/docs/en/web-quickstart)**
  need no CLI but leave the developer to match the session to the story.
- **Remote Control** keeps the work on a computer that must stay awake.

**Effort hypothesis** — L. Native trials must establish unattended branch
publication, integration and session access on the supported hosts.
