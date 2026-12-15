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
for the publisher. Dashboard handoff and full workflows while disconnected
remain unverified.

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

## Order and scope reduction

Start with Codex Cloud. Manual terminal access works for both actions.
Add the input indicator next and access from another computer last.
Defer in reverse order. The follow-ups are independent of each other.
Cursor and Claude Code stand alone. Cursor follows Codex because its
documented run identity makes recovery easier to evaluate.

Estimates are relative. S covers one existing host workflow, M crosses
dashboard and host behavior, and L also changes how the dashboard and
installed workflow exchange evidence.

## Stories

<a id="run-open-dough-tasks-in-the-cloud"></a>

### Start Codex Cloud work and open its terminal from the dashboard

**Identity:** SEED-339#run-open-dough-tasks-in-the-cloud
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1007-start-codex-cloud-work-and-open-its-terminal/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"55631444099d46c9554ffc666ee55b5c4dd5be7bcd2f17b0acc7473d57d7945e","plan":"7bdafb84ad6f8c3d9b3b19540241ab4248ad8283b5f756b089acca7485171c77"}}
```

#### Goal

A developer can start Refinement or Execution in Codex Cloud from a
story, let the work continue with their computer asleep and open the same
interactive terminal from the dashboard that launched it.

#### Scope

Offer Codex Cloud for both [existing story actions](../../dashboard/src/launchWorkflow.ts).
Assume a signed-in developer, a connected project with the necessary
skills, tools and Git access, and a successful launch from published work.
Use normal tracked Refinement and a ready story in Trunk Mode for the
first Execution example. Preserve each action's assignment, checks and
authority to publish. Keep local starts available.

The developer can open the thread on demand without waiting for an alert.
Closing and reopening the terminal must not repeat the initial instruction,
claim or launch. Keep published progress and closure grounded in origin.
A finished Codex turn alone cannot establish either.

This first story covers the successful path. It leaves input detection,
a second machine, special launch options, ambiguous submission recovery
and a new notification channel outside its scope.

#### Key examples

- **Refinement.** A developer starts a queued story in Codex Cloud.
  Preparing appears once. From that story they open the terminal, see
  the original instruction and can send a follow-up. When refinement
  lands, the seed and plan are published and the story stays queued.
- **Execution.** A developer starts a ready story in Codex Cloud. After
  the Take is published and Codex accepts the task, the developer puts
  the computer to sleep. On return they can open that same thread from
  the launching dashboard and inspect its result. Normal wrap-up on
  origin determines when the story is done.

**Effort hypothesis** — L, medium confidence. Verify both workflows in a signed-in
Codex Cloud environment with an authorized disposable project and CI.

<a id="show-when-codex-cloud-needs-input"></a>

### Show when Codex Cloud needs input on the launching dashboard

**Identity:** SEED-339#show-when-codex-cloud-needs-input
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer who started Refinement or Execution can see **Needs input**
on that dashboard without keeping the terminal open. A pending question
or approval leads to the same terminal. Opening it grants no approval.
After the developer answers and work resumes, the indicator clears.
A later request can appear again.

Use the recorded cloud launch. Silence or a finished message alone
cannot establish a wait. OS alerts and other dashboards are out of scope.

**Effort hypothesis** — L, low confidence. The live trial missed a wait
in the provider status. A reliable signal may require the workflow to
report a request and its resolution explicitly.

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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

A developer starts a hosted Claude Code session from the dashboard and
can reopen it after time offline to inspect the outcome. They can tell
whether it ran on the requested published revision. A fallback to another
revision or transfer of unrequested local edits would invalidate the run.
Local remote control alone cannot keep work going when the machine is off.

**Effort hypothesis** — L, low confidence. Confirming what Claude started
and recovering its report may require the hosted workflow to supply evidence.
