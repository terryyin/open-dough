# Choose model and reasoning effort for cloud sessions

**Identity:** SEED-339#choose-model-and-reasoning-effort-for-cloud-sessions

**Source:** [Choose model and reasoning effort for cloud sessions](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#choose-model-and-reasoning-effort-for-cloud-sessions)

## Goal and scope

Use the selected Codex Cloud model and reasoning effort on the opening turn
of tracked Refinement or eligible Execution. Each choice can delegate to the
cloud default. Returning to the saved session shows the request and what
Codex confirms for that turn, including resolved defaults when available.
Keep local launches, published-story admission, attachment restrictions,
and default-only cloud starts working. Other providers, session filtering,
finish and input signals, and changes to settings after launch are deferred.

## Current decisions

- Use one Codex Cloud offering for the signed-in account, keeping it distinct
  from the local daemon's catalog and workspace configuration. Reuse the
  typed [host options](../../../dashboard/src/launchHostOptions.ts) and
  [launch request](../../../dashboard/src/launchRequest.ts) flows.
  The optional request values express user intent. Omit either value to
  delegate that setting to Cloud. Use the provider's current default model
  as the basis for an effort-only choice.
- Keep the published revision pin and existing execution and refinement
  guards in [cloud admission](../../../dashboard/server/cloudLaunchAdmission.ts).
  Validate explicit selections at the cloud boundary, including refreshed
  offerings or a native refusal, before treating the opening turn as accepted.
  When acceptance is ambiguous, preserve the existing recovery cues and
  original thread identity if known. Never auto-retry the submission.
- Persist optional host-confirmed opening settings on the existing
  [native session record](../../../dashboard/src/hostSession.ts), correlated
  to its accepted turn. Read the requested values from the saved request.
  Treat fields absent in new and older records as unknown. A catalog entry,
  launch argument, or later session setting cannot establish what the opening
  turn used.
- Keep launch state machine-local and Git authoritative for workflow state.
  Reuse the existing fresh story pin and refresh coordinator under
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
- Follow [ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  for real hosted acceptance. Use the existing builders and Dashboard page
  objects in E2E. For isolated UI proof use Vitest Browser Mode with typed
  options and Start callbacks. Follow
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises

| Consumer | Observation in preparation on 2026-12-20 | Execution evidence still needed |
| --- | --- | --- |
| Explicit hosted submission (1, 4–5) | Installed Codex CLI 0.179.0 lists `--model` alongside `--cloud`. Its [versioned cloud path](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/exec/src/remote.rs#L122-L147) passes no effort. `npm exec --yes --package @openai/codex@0.180.0-alpha.8 -- codex exec --cloud --json --model probe --effort high --help` listed all four flags, and [the tagged path](https://github.com/openai/codex/blob/rust-v0.180.0-alpha.8/codex-rs/exec/src/remote.rs#L122-L149) passes effort through to the initial turn. | Help does not reach submission. Probe the release candidate available for delivery with the actual signed-in Cloud account and representative project. |
| Hosted offering (1, 4–5) | [Codex developer commands](https://learn.chatgpt.com/docs/developer-commands#manage-chats-with-agents) document model and effort selection in interactive Cloud chats. [Cloud picker implementation](https://github.com/openai/codex/pull/60651) describes account-scoped discovery. The Dashboard local catalog reads from the local daemon and is inapplicable as cloud evidence. | Find a supported programmatic route that reads the offering and default model for the same account and context as the Dashboard launch. |
| Launch receipt and opening settings (2–5) | [Dashboard submission](../../../dashboard/server/hosts/codex/cloud.ts) recognizes a thread ID and first-turn acceptance and then drains the stream. The Lizard example observed default settings only in the terminal. | Identify provider evidence the Dashboard can read for that opening turn, even when fields are absent. A manual terminal read may corroborate the values. |
| Existing hosted start (4–5) | At `b9a40bec9` on macOS with Node 24.21.0, `caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-codex.spec.ts e2e/launches/agent-launch-cloud-execution-codex.spec.ts` passed 7 cases. The controlled CLI observed one submitted invocation in the normal start cases. The stale-story and base-CI gates held submission, and a refusal surfaced on the story card. | The controlled CLI establishes the Dashboard route. Real settings and refusal signals belong to slices 1–2 and 5. |
| Returning to tracked work (3–5) | In the same checkout and profile, `caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-refinement-return.spec.ts e2e/launches/agent-launch-cloud-execution-return.spec.ts` passed 2 cases. Each reopened its stored cloud identity without resubmitting after the workflow published its result. | The current fixture does not report opening settings. Extend it using the observed native form. |

## Ordered slices

### 1. Establish a usable hosted offering and explicit start

Type: Behavior
Status: planned

Behavior — With access to an isolated project in Codex Cloud, read the
current account offering including supported efforts and the default model.
Submit one benign opening turn with a supported pair using the prospective
Dashboard entry point.

Proof — Before account or paid checks, obtain Terry's authorization for the
isolated project and trials in slices 1–2 and 5 together. Use the existing
signed-in Codex profile. Record the supported programmatic discovery call,
CLI version, project/environment, account context without credentials, and
redacted offering result. Compare to the native Cloud picker. Start from
that representative checkout with
`codex exec --cloud --json --model "$chosen_model" --effort "$chosen_effort" "$probe_prompt"`
on the candidate CLI and inspect provider admission and the first turn.
Use a harmless prompt that makes no repository changes and does not ask the
model to identify itself. Record the thread ID and provider evidence for each
explicit value. If only Terry can operate the signed-in host, ask for the
catalog and all isolated rounds in slices 1–2 together, including the
provider confirmation and refusal evidence listed there.

A release that omits the effort path or an interactive picker with no
supported programmatic offering blocks dependent implementation. Stop and
reassess the remaining plan using the exact failed operation. Keep account
credentials in the native client.

### 2. Verify independent defaults and native refusal signals

Type: Behavior
Status: planned

Behavior — In the same hosted profile, each omitted setting resolves
independently. An unavailable explicit choice receives an observable
refusal or is filtered out by authoritative offering validation.

Proof — Repeat the isolated command from slice 1 once with neither flag,
once with only `--model`, and once with only `--effort`. Check the settings
of each original opening turn through the Dashboard-consumable provider
evidence, including after reopening by ID without sending another turn.
Compare to the native transcript. Run a stale-choice round with an ID
or pair the account does not offer and verify where it is rejected and
whether a thread or turn was created. Record the exact commands or operator
steps, accepted signals, field availability, and how they correlate to
thread and turn. Distinguish explicit rejection from transport uncertainty.
If no supported path establishes that explicit values were applied, or the
provider silently substitutes them without a reliable preflight guard, stop
the affected delivery and take the evidence to Terry for scope judgment.

### 3. See the opening settings on a default cloud session

Type: Behavior
Status: planned

Behavior — Start tracked Cloud Refinement with defaults and return after
a Dashboard restart. Its original entry shows both requests as **Default**
and each effective value as provider-confirmed or **Unknown**. A saved cloud
record from before settings evidence was collected still opens.

Proof — Extend the controlled
[return journey](../../../e2e/launches/agent-launch-cloud-refinement-return.spec.ts)
to reload the persisted record after provider confirmation. Use the native
response shape from slice 2 and a missing-field control. A unit on the typed
session reader covers an old record and mismatched thread or turn evidence,
where only correlated values can populate settings. Keep the original
terminal access and one-submission assertions.
[SessionEntry](../../../dashboard/src/SessionEntry.tsx) is near the file
limit at 244 lines. Keep its launch-entry responsibilities cohesive by
placing hosted settings presentation in its own component if it grows past
the limit. Run its existing local and hosted readers.

### 4. Start Cloud Refinement with an explicit model

Type: Behavior
Status: planned

Behavior — Choose a model offered to the hosted account and start once.
Cloud uses that model and resolves effort. The saved session shows the
requested model and its native result. A lost catalog leaves default launch
usable. An unavailable model is explained and the request never falls
through to the local host or to a default.

Proof — Use the [Cloud Refinement journey](../../../e2e/launches/agent-launch-cloud-codex.spec.ts)
with distinct controlled local and cloud offerings. Assert the selected
model in the native submission and in the saved settings after return,
and no explicit effort on the wire. Exercise a stale selection at admission
with no submission, and preserve the journey where native refusal reports
one attempt. The typed dialog case supplies cloud/local options and an
observed Start callback to cover toggling location and preserving local
choices. Keep any effect on `LaunchDialog.tsx` (239 lines) within the file
limit by moving the settings section into its own component if needed.
Effort choices remain at the provider default in delivered UI until slice 5.

### 5. Start either tracked workflow with explicit cloud effort

Type: Behavior
Status: planned

Behavior — Select a supported model and effort together, or pick just an
effort supported by the cloud default model. The opening turn uses the
selection and the saved entry shows the corresponding request and native
result. An effort made invalid by a changed model or offering is explained,
and a refusal or lost acknowledgment never starts a second turn.

Proof — Extend the [Cloud Execution journey](../../../e2e/launches/agent-launch-cloud-execution-codex.spec.ts)
to start with effort only and preserve its real Git admission, base-CI
confirmation, one hosted Take and same-thread return. Exercise the pair
through the shared tracked launch boundary in Refinement. Typed backend
cases supply the request and authoritative offering for model-only,
effort-only, combined, and stale pairs, including the current cloud default
model. Frontend cases drive the model and effort controls with distinct
local and hosted inputs. Complete ADR 0005 proof with a candidate Dashboard
on the authorized isolated project, one Refinement using a pair and one
eligible Execution using effort only. Verify the native initial settings,
opening-turn count, saved reading after restart, and only the corresponding
workflow operations on the disposable project.

## Local gates

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Obtain checkout-bound setup, use the project's existing formatting and
authored lint before focused runs, and typecheck Dashboard contract changes.
Run the affected frontend and backend launches directories for shared control
or admission changes and the cloud E2E set for the admission, persistence,
and reopen boundaries. Include existing local launch readers when editing
their shared dialog or session surface. Run long macOS checks from the fully
awake machine on AC under `caffeinate -s -i`, for example
`caffeinate -s -i npm run --silent test:e2e -- --workers=1 e2e/launches/agent-launch-cloud-*.spec.ts`.
Use the shared proof selection rules to add checks only for surfaces or
contracts the actual edit affects. Follow the repository's test authoring
rules, including default timeouts.

## Plan review

The slices extend one launch and one saved record. Default delegation uses
the same request model alongside explicit selection. Provider discovery,
refusal, and confirmation are bounded by slices 1–2 before dependent changes.
No separate refinement pass was needed after reviewing the slice boundaries,
proof ownership, and the two early probes. No remaining slice-specific concern
was found outside those probes.
