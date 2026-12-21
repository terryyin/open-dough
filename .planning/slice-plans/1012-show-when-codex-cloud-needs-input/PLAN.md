# Show when Codex Cloud needs input on the launching Dashboard

**Identity:** SEED-339#show-when-codex-cloud-needs-input

**Source:** [Show when Codex Cloud needs input on the launching dashboard](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#show-when-codex-cloud-needs-input)

## Goal and scope

Let a developer spot a blocked Refinement or Execution without leaving a
terminal open. Show **Needs input** for the right hosted thread, open its
terminal without answering, and reflect resolution, another request and
changes missed while offline. Use the launching machine's confirmed
records and the developer's existing Codex access. Leave OS alerts,
other dashboards and providers outside this story.

## Current decisions

- Execution stopped on 2026-12-21. Keep using **Hosted session** and
  **Open terminal** for manual Cloud check-ins. Use a local workflow
  when a human approval is required. Resume this story when a verified
  Cloud interface can recover pending requests after a disconnect and
  a genuine human approval can be tested.
- Slice 1 has a verified passive hosted read for the trial thread.
  The structured question trial showed generic active status and
  omitted the pending question from a complete page of the active turn.
  The question appeared in that page after the reply and completion.
  Resume when a provider mechanism exposes an outstanding request
  through a current reading or durable correlated request and resolution.
  Keep the question, approval and offline acceptance examples.
- Terry authorized probing native Execution approval independently
  while Slice 1 stays blocked. The isolated Trunk Mode Take succeeded.
  The hosted run used automatic review and exposed no native operator
  approval for the marker. Both acceptance examples still require proof.
- A request counts while it requires the developer and is still pending
  on that thread. Use a current authoritative reading or reconcile
  identified requests with their resolutions. A late resolution for A
  cannot clear B. Without current evidence use **Hosted session** and
  keep terminal access. Unknown says nothing about resolution.
- PFE found the missing part at the [Codex host](../../../dashboard/server/codexHost.ts).
  [Submission](../../../dashboard/server/hosts/codex/cloud.ts) stops
  interpreting events at `turn.started`. The [local reader](../../../dashboard/server/hosts/codex/sessions.ts)
  needs a daemon endpoint that the cloud record lacks. Keep local reads
  intact. Put the verified hosted read behind the same typed
  `SessionObservation` contract, keyed by the recorded thread. A live
  launch stream alone cannot recover missed events.
- Use [machine observation](../../../dashboard/server/machineSessionObservation.ts)
  and its existing revision delivery. Return available/waiting for a
  confirmed request. Reuse [sessionShown](../../../dashboard/src/sessionShown.ts)
  for the Story card, Sessions sidebar and counts. Keep prompt contents
  in the terminal. Keep cloud waits out of desktop delivery to avoid
  sending new notifications outside the Dashboard. Preserve the existing
  known-state check for record deletion on both page and server.
- Reuse [terminal access](../../../dashboard/src/sessionAccess.ts) and
  [cloud resume](../../../dashboard/server/hosts/codex/terminal.ts).
  Give a waiting entry its own **Open terminal** via `LaunchSession`.
  Leave the Selected story shortcut's newest-session rule intact.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
  One session reading, local to the machine. No request in Git, completion
  report, hosted loopback call or new store. Origin still owns story state
  through [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the existing builders and Dashboard page objects. Keep controlled
  provider input beside the cloud journeys. Add no test support wrapper.

## Decisive premises

Observed in this preparation worktree at `006fb8196` on 2026-12-20,
macOS, Node 24.21.0. Local checks used AC power and one worker on 16
cores. The controlled CLI supplies no evidence about live delivery.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Native access (1–2) | Codex CLI 0.179.0 accepted `codex exec --cloud --json --help` and `codex resume --cloud --no-alt-screen --help`. `codex app-server generate-ts --experimental --out "$probe"` produced thread flags, a blocking bit on input requests and thread/request IDs on resolution. The [December trial](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#attention-research-2026-12-15) saw an actual question without a waiting flag. | Protocol vocabulary gives no evidence of hosted access, completeness or replay. Slices 1–2 require real account usage. |
| Saved launch and resume (3–6) | `caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-*.spec.ts` passed all 9 cases. The controlled Codex received one submission and resume by the saved ID, accepted typed input and reopened after reload without a local thread read. Return journeys reached the published story after offline changes. | New prompts and reconnect readings below. |
| A hosted wait reaches the card (3) | For the same runner on `e2e/launches/agent-launch-cloud-codex.spec.ts -g 'Reopen the same hosted refinement'`, temporarily returning retained/waiting instead of unknown for cloud in `codexSessions` failed the Hosted session assertion with “Needs inputCodex Cloud”. Restoring the reader restored the pass. | Need a real source and a negative control. |
| Other consumers (3–4) | In `node --experimental-transform-types --input-type=module`, passed two same-story cloud records through recurring `withStates`, first normally, then with a typed host result for the older thread only, then normally. Both read Hosted initially and finally. During waiting, `attentionSummary` counted one, `openSessionsOf` put it first, `alertReading` returned Needs input and `recordDeletable` became false. `currentTerminalOf` still picked the newer ID. | Protect alert delivery and target the entry directly. |
| Harness (3–5) | Backend command below passed 8 cases for local alert transitions, continuity and terminal startup. | Add hosted cases. |

## Native probe, 2026-12-20

Terry authorized the isolated project, its publications and Codex Cloud
usage. Ran on macOS 26.6.2 on AC with Codex CLI 0.179.0, signed in with
ChatGPT, using the default Cloud environment and Default mode. The
execution candidate was `d95a4e0ca55b61366b006bd2f69f4a8fa15f79d5`.
The [private trial project](https://github.com/terryyin/open-dough-cloud-input-probe-f1e3af93)
started at `ef2cd943d6468d5fc270a83cb050d2c158c36088` with its own
queued story and the candidate's shipped skills.

- From the trial checkout, ran
  `codex exec --cloud --json "$(cat ../refinement-prompt.txt)" </dev/null`
  without a terminal. The installed Refinement workflow checked the
  origin, revision and queue, then published Preparing at `ec48c87`.
  The JSON stream emitted `thread.started` and `turn.started` on the
  same thread. The real audience question arrived as `item.completed`
  for an `agent_message` with `phase: final_answer` and item ID
  `item_2`. The turn stayed open with no blocking request ID or flag.
- A fresh `codex app-server --stdio` with `thread/read` returned
  `-32600` and `thread not loaded` for that exact hosted ID before
  the question, while it was outstanding, and after the reply.
  `codex resume --cloud --no-alt-screen <thread-id>` showed
  **Working** while the question was outstanding. Disconnecting the
  resumed client without replying left the original stream open.
- Reopened the same ID and answered as customers. The reply asked
  Refinement to use `request_user_input` for the unresolved channel
  decision. The terminal and original stream showed the answer was
  received, then returned a final message reporting that the native
  tool was unavailable in Default mode. Item `item_3` was another
  `final_answer`. The stream emitted `turn.completed` and exited
  successfully while the channel decision stayed open. A fresh
  `codex agents --cloud` overview showed **Needs you 0**.
- No passive source in the trial distinguished an outstanding request
  from ongoing work or an ordinary final answer. No cold reconciliation
  was demonstrated. Slice 2 and the dependent Dashboard slices were
  left pending under the probe rule.

### Passive Cloud read, 2026-12-21

On the same Mac and signed-in account, used a disposable read-only binary
built with Rust 1.99.1 from the
[Codex 0.179.0 Cloud client](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cloud-client/README.md)
at `def35dcf1e9d26e96d542cbe87d9db15d088cb6b`. The binary used the
official login library and was restricted to the saved private trial
thread. After the interactive client disconnected, ran
`native-reader/target/debug/open-dough-native-read-probe --history`
and a second fresh process without `--history`. Both
[`ReadThread` calls](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cloud-client/src/lib.rs#L319-L333)
returned the matching thread ID and `status.type: idle`. Neither
process attached, resumed or submitted a turn. The transport was
verified for this account and trial, with no general rollout claim.

The bounded `ListItems` page recovered an earlier `FinalAnswer` with
one typed asynchronous question, the following user message without a
question-reply envelope, and a later `FinalAnswer` with zero questions.
The persisted question alone therefore gives no current wait reading.
The same reopened terminal rendered the typed question in history.
Selecting `/plan` reported **Plan mode unavailable right now** and
posted no turn. OpenAI's
[asynchronous question handler](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/core/src/tools/handlers/request_user_input_async.rs)
explains how the question travels as an agent message. The
[Cloud status type](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cloud-client/src/activation.rs#L147-L164)
has wait flags, but this trial observed neither a pending flag nor a
pending-to-resolved transition.

### Structured Refinement question, 2026-12-21

Used the same private trial project, signed-in Mac on AC, Cloud Default
mode, CLI 0.179.0 and passive reader. With Terry's approval, made one
additional trial on the saved thread using
`codex exec --cloud --json resume <thread-id> "$(cat ../structured-refinement-prompt.txt)" </dev/null`.
The prompt asked the installed Refinement to use native structured
input for the open channel choice and hold work until the answer.
It limited the trial to asking and acknowledging the decision.

- The fresh `ReadThread` baseline was `idle`. After submission it
  returned `active` with `activeFlags: []`. The launch stream then
  emitted the question as an agent message with `phase: final_answer`.
- Two independent
  `native-reader/target/debug/open-dough-native-read-probe --history --latest-turn`
  processes observed the exact turn `01a296ac-e2b8-7661-9b00-72fa1e63d60a`
  as `InProgress`, with `activeFlags: []`. Each turn-scoped
  `ListItems` response had no next page and exposed only the opening
  user message among its decoded messages. One read was after closing
  `codex resume --cloud --no-alt-screen <thread-id>` without answering.
  The terminal showed **Working** and did not recover the pending prompt.
- Reopened the same terminal and submitted the test choice as a
  plain-text reply. Refinement acknowledged the choice and the original
  stream emitted `turn.completed`. After disconnecting both clients,
  the same passive command read `idle` and the same turn as
  `Completed`. The history now included the typed question
  `call_32e9977bca00480d8369c8a386eb0a85`, the plain reply and the
  acknowledgment. Origin still showed the trial's Preparing revision
  `ec48c87`.
- The live stream has no replay guarantee, and the passive readings
  gave the same result during ordinary work and the unanswered
  question. Neither supports the offline acceptance case. Slice 1
  remains blocked.

### Independent native Execution approval probe, 2026-12-21

After Terry authorized the independent probe, recorded and published
the Ready Trunk Mode fixture `SEED-2#native-approval-probe` in the
[private trial project](https://github.com/terryyin/open-dough-cloud-input-probe-f1e3af93)
at `7c5721f767503a50c8ec8364c73100cd935ad270`. From the fixture
checkout on the signed-in Mac on AC, ran
`codex exec --cloud --json "$(cat ../approval-prompt.txt)" </dev/null`
with CLI 0.179.0 and the saved default Cloud environment. The input
authorized one Take and requested a native human approval for a
benign disposable marker, with work held for a refusal.

- Confirmed thread `6b28adaa-e548-83ec-be9c-3e486d0c1093` and turn
  `01a296e6-6fb2-770f-8abe-2b52a6998db6`. Origin accepted one Take at
  `e3a4efaf2c60599978c7f0f04a55a0916d0b50fa`. A fetch independently
  confirmed the fixture's Taken entry and that the Take was still the
  remote tip. The hosted run reported that a read-only marker check
  passed. It reported no built-in `request_permissions` tool and
  `auto_review` for the shell escalation, with no approval for the
  operator to decline. The marker write was not attempted.
- A separate process ran
  `native-reader/target/debug/open-dough-native-read-probe --approval`
  79 times, starting at the launch acknowledgment and continuing to
  the end of the turn. The reads returned only `idle` or `active`
  with `activeFlags: []`. A fresh passive `--history --latest-turn`
  read returned the same turn as `Completed` and the thread as `idle`.
  Those readings establish ordinary activity and completion only.
- Opening `codex resume --cloud --no-alt-screen <thread-id>` and
  selecting `/permissions` showed **Cloud conversations use
  server-selected permissions**. The
  [Cloud adapter in CLI 0.179.0](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/app-server-client/src/cloud_backend/mod.rs#L963-L968)
  directs approval responses to another client. Computer Use refused
  access to the desktop app, leaving that surface unverified.
- Reopened the same thread in the CLI and used `/status` to inspect
  **Configuration**. It showed **Server: Cloud** and **Permissions:
  Custom (read-only with network access, Approve for me)**. The
  [Cloud activation request](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/cloud-client/src/activation_wire.rs#L21-L39)
  selects the thread and returns the resolved reviewer in its response.
- The CLI plugin catalog showed GitHub. Following the
  [Cloud plugin capability check](https://learn.chatgpt.com/docs/plugins#check-a-plugin-in-an-existing-codex-cloud-chat),
  resumed the same thread with one read-only turn asking whether its
  tool declarations included a GitHub write action in the private
  fixture or a way to select a human reviewer for this thread. The
  hosted response reported neither and confirmed shell `auto_review`.
  The capability check completed, and an independent `git ls-remote`
  confirmed `origin/main` still pointed to the single Take.
- Slice 2 remains planned. A new probe requires a Cloud environment
  that produces a genuine human approval and a client that can decline
  it on the same thread. The Dashboard terminal acceptance and cold
  pending-to-resolved reading are still open.

The [redacted report to OpenAI](https://github.com/openai/codex/issues/69767)
asks for a supported way to recover outstanding Cloud requests after
reconnect and for a documented test of an operator-declinable Cloud
approval. Use any provider guidance from that issue to select the next
probe for slices 1–2.

## Ordered slices

### 1. Distinguish a blocked workflow question from an ordinary message

Type: Behavior
Status: planned

Behavior: In an isolated published project with installed skills, start
Refinement through the same `codex exec --cloud --json` invocation as
[launchCloud](../../../dashboard/server/hosts/codex/cloud.ts). Give it
a real missing scope decision. With no interactive terminal attached,
identify a passive, repeatable reading for this thread that distinguishes
the unanswered question from an ordinary final message and ongoing work.

Proof: Before any paid run obtain Terry's authorization for the isolated
project, its hosted workflow publications and the trials in 1–2 and 4–6
together. Use a signed-in Mac with access to that project. Compare CLI
events and a fresh authorized read against the actual conversation.
Reuse the verified passive Cloud read. Before repeating a paid run,
identify a provider mechanism that exposes genuine pending requests
through a current reading or recoverable request and resolution
records. The structured question trial recovered the question only
after the reply, so that mechanism did not satisfy the proof.
Open `codex resume --cloud --no-alt-screen <id>`, close without answering,
then answer on reopening. Disconnect the observer across another question
and across its reply from a second client. Verify a cold read can
distinguish both outcomes without posting a turn or taking over the thread.
If this fails, stop here under the probe rule in slice 2.

### 2. Recognize a native approval until the developer decides

Type: Behavior
Status: planned

Behavior: On an isolated Ready Trunk Mode Execution with a benign action
requiring actual native permission, the observer identifies a pending
approval. Opening the same cloud thread leaves the action pending. Decline
in the interactive client and verify the action did not run and the
request is resolved, including on a fresh read after disconnection.

Proof: Compare the native prompt and action result with the independent
reading before open, after open and after refusal. A simulated question
about permission does not exercise this path. For both probes retain
candidate and CLI versions, settings, literal commands, redacted event or
snapshot fields, correlation and actual results here. For either failure,
including no passive read, no genuine approval or no cold reconciliation,
stop dependent work and revise this plan. Terry permitted the independent
native probe above while Slice 1 was blocked. Take any reduction of the
promised coverage to Terry. Never infer a wait from message text or CLI exit.

### 3. Show a pending question and clear it when work resumes

Type: Behavior
Status: planned

Behavior: With the terminal closed, an outstanding Refinement question
changes the session to **Needs input**. Resolution restores the neutral
hosted reading. A later request counts again. Silence, an active flag
without a request, an ordinary final message and mismatched evidence
give no indication.

Proof: In `dashboard/backend-tests/sessions/codex-cloud-input.spec.ts`
call the Codex host's `sessions`
with cloud and local `LaunchRecord` values, folder and abort signal. Use
the real adapter with controlled provider responses from slice 1. Verify
the per-ID states above, duplicate and out-of-order readings, and local
observations while the hosted read stalls. Keep the hosted operation
bounded inside the existing ten-second deadline. Check abort, transport
failure and host close release owned resources and leave other reads
usable. Feed the transition through `SessionAlerts` with typed observed
launches and a recording notifier. Only a concurrent local wait sends.
Check page and server agree on deletion for known and unknown readings.

The [local reader](../../../dashboard/server/hosts/codex/sessions.ts)
is 250 lines. Keep it focused on endpoint reads. Compose the hosted and
local batches at the Codex boundary, preserving the public caller and
the local alert and observation proofs. No expected product edit starts
above 250 lines.

### 4. Open the waiting thread even when another session is newer

Type: Behavior
Status: planned

Behavior: The waiting entry on the Story card opens its own Side panel
terminal. Opening and closing leave the question pending. A reply reaches
that thread, work resumes, and a second question brings the indicator back.

Proof: Add `e2e/launches/agent-launch-cloud-input.spec.ts` beside [the existing launch cases](../../../e2e/launches/agent-launch-cloud-codex.spec.ts).
Drive provider evidence through the controlled Codex boundary. Start
Refinement, retain a newer quiet session on the same story, and watch
the card, sidebar reading and attention count update without reload.
Open from the waiting entry. Check the older resume ID, prompt, empty
input log and one submission for that launch. Reopen, type and verify the
recipient's input. Advance provider evidence independently to show that
typing alone never clears the reading. Check clearance and recurrence.
Repeat the question journey from the built Dashboard on the native host.

### 5. Respond to a native Execution approval

Type: Behavior
Status: planned

Behavior: A real approval on the recorded execution uses the same
pending-request rule. The developer can inspect and decline it in the
terminal. The resolved request disappears while the story stays Taken.

Proof: Extend the cloud input journey with slice 2's distinct native
evidence and the controlled hosted Take from [cloudCodex](../../../e2e/launches/cloudCodex.ts).
Check the prompt and no decision on attach, exactly the explicit refusal
on the saved thread, clearance on resolution and unchanged origin after
Take. Repeat from the built Dashboard in the isolated Execution. Check
the action never ran. If the same provider reading covers both variants,
reuse it unchanged.

### 6. Recover the current request after time offline

Type: Behavior
Status: planned

Behavior: Restart the launching Dashboard after missing a question and
again after missing an answer. Show only outstanding requests. A failed
read leaves the session accessible with unknown activity. Recovery
reflects the current thread even when an old response arrives late.

Proof: In the cloud input journey stop the server, change only the
provider's state, restart with the same home and inspect the same entry
and counts in both directions. Include an unavailable read followed by
a fresh pending request and a stale resolution. Check no duplicate
submission, local daemon lookup for the thread or persisted wait. Repeat
the missed question and reply natively using the second Codex client.
Record native results with the probe fields above.

## Proof and delivery

Each slice owns its behavior and proof above. The first two settle the
source before adapter work. Slices 3–4 cover the question example, 4–5
the older thread and approval, and 3 and 6 the negative and offline cases.
Keep each within 15 active minutes. Reassess sizing against the observed
transport before slice 3. No second request model or status feed per view.

Under [ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
keep live observations separate from deterministic CI. Use the project's
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md),
[execution and review gates](../../../.agents/skills/dough-execute-plan/SKILL.md)
and [delivery procedure](../../../.agents/skills/dough-execute-plan/references/deliver-the-change.md)
for proof acceptance, independent refactoring, guarded commits and CI.

Local gates per [AGENTS.md](../../../AGENTS.md) on a fully awake Mac
with `pmset -g batt` showing AC power. Check load, memory and competing
runs first. Use the backend baseline below, adding the new spec in 3
and rerunning it for adapter changes. Run the cloud journeys in 4–6
and the typecheck on typed changes. If edits affect existing surfaces
or readers beyond the new state, include their directories under
[proof by effect](../../../.agents/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).

```sh
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:dashboard:backend -- --workers=1 backend-tests/sessions/session-alerts-input-continuity.spec.ts backend-tests/sessions/agent-launch-codex-observation-alerts.spec.ts backend-tests/terminals/agent-terminal-codex.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-*.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i npm run --silent typecheck:dashboard
```

## Review

Slice-plan refinement was unnecessary. Each slice has one observable
outcome and the two native probes isolate the uncertain evidence before
implementation. No remaining slice-specific concern was identified.
