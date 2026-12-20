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

## Order and scope reduction

Add the input indicator next, then access from another computer.
Defer in reverse order. Neither of those last two requires the other.
Cursor and Claude Code stand alone. Cursor follows Codex because its
documented run identity makes recovery easier to evaluate.

Estimates are relative. S covers one existing host workflow, M crosses
dashboard and host behavior, and L also changes how the dashboard and
installed workflow exchange evidence.

## Stories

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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer launches Open Dough work on a Cursor Cloud Agent and can
return after a dashboard restart to inspect the same run and any branch
it produced. A lost response must not lead to duplicate work. The developer
can distinguish a provider branch from changes accepted on the project's
target, even if no other cloud host is supported.

**Effort hypothesis** — M, medium confidence, assuming Cursor's documented
run identity and result suffice without changing the installed workflow.

<a id="run-tasks-with-claude-code-in-the-cloud"></a>

### Run Open Dough tasks with Claude Code in the cloud

**Identity:** SEED-339#run-tasks-with-claude-code-in-the-cloud
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1010-run-tasks-with-claude-code-in-the-cloud/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"267156c5a2313e86aee98e0c5e7e337e1e6fe464a5b159327566d291b315fc52","plan":"599886fcd73d3887ffcda974766c2bc93564aaef00a8c8c2e005f31841fdadcf"}}
```

#### Goal

A developer starts Refinement or Execution in a hosted Claude Code session
from the Board and can switch the computer off. Later they reopen that
session from the story, see what it did and know that it worked from the
published revision they asked for.

#### Scope

Use the two story actions with default settings, under the same conditions
as Codex Cloud: a queued story for Refinement, a Ready Trunk Mode story for
Execution, and a connected project with installed skills and published
input. The claude.ai account needs access to the repository. The hosted
workflow owns its assignment, checks and publication. Local starts stay
as they are.

- **Requested revision.** The dashboard asks for the exact revision it
  verified on origin. Before any change the hosted session compares it
  with what it fetched and states both. On a mismatch it stops without an
  assignment, so a published Preparing or Take means the check passed.
- **Published content only.** Starting sends nothing that is absent from
  origin: no uncommitted edits, unpushed commits or other local branches.
  The developer's checkout may hold such work and stays untouched.
- **Reopening.** The story links to the session on claude.ai, which opens
  in the browser on any device signed in to the account. Before Start the
  dialog says so. The link survives dashboard restarts and stays with the
  story in Backlog, Taken and Recently done.
- **What the dashboard knows.** It shows a hosted session without claiming
  that it is working, waiting or gone. Published Git establishes Preparing,
  Taken and Done.
- **Failed starts.** A refused start shows the reason and saves no session.
  When the result is unknown, the story says to check claude.ai first and
  the dashboard does not submit again.

Deferred: an embedded terminal, needs-input status and alerts, model and
effort choices, Story Branch Mode, ad hoc work, recovering an unknown
start, stopping a hosted session from the dashboard, and sessions started
outside it.

#### Key examples

- **Refinement.** Start a queued story and close the laptop. Back at the
  Board the card shows the refined story and its plan with Preparing
  cleared. Opening the session shows the conversation, beginning with the
  requested revision and the matching fetched one.
- **Execution.** Start a Ready Trunk Mode story. One Take appears. After
  time offline the story is in Recently done and its session still opens.
- **Local work in progress.** The project checkout is on another branch
  with uncommitted edits and an unpushed commit. The hosted session starts
  from the published revision without them and the checkout is unchanged.
- **Another revision.** Origin moved or the host cloned something else. The
  session states both revisions and stops. The story stays in Backlog with
  no assignment, and its session shows why.
- **No closure yet.** The session has finished but origin holds only the
  Take. The story stays Taken and the session opens.

#### UI

Start offers **Run in Claude Code cloud** where Codex offers Codex Cloud.
The dialog names the publication it authorizes, plan usage, and that the
session opens on claude.ai. Where a local session offers **Open terminal**,
a hosted Claude session offers **Open on claude.ai**.

#### Architecture

The evidence has three independent owners, much like a courier shipment.
The launch record is the waybill: session link and requested revision. The
hosted revision check is the depot scan. Closure on origin is the delivery
receipt. Unlike a courier, Claude Code offers no documented status feed,
so silence carries no information. This follows
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state),
which keeps launch records on the machine and published progress in Git.

Submit from a checkout that contains only the published target, so an
upload by the CLI cannot carry local work. Share the hosted instruction,
admission and revision pin with [Codex Cloud](../../dashboard/server/cloudLaunchAdmission.ts).

#### Alternatives considered

- **`--teleport` in the embedded terminal** opens a copy whose replies
  never reach the hosted session.
- **[Prefilled claude.ai links](https://code.claude.com/docs/en/web-quickstart)**
  need no CLI but leave the developer to match the session to the story.
- **Remote Control** keeps the work on a computer that must stay awake.

The main doubt is unattended progress. A session that starts correctly can
still wait for a permission or lack push access, which would meet the
wording and miss the purpose. The plan checks this first in a paid run.

**Effort hypothesis** — M, low confidence until that run. Most of the
launch path exists for Codex Cloud.
