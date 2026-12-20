# Choose model and reasoning effort for cloud sessions

**Identity:** SEED-339#choose-model-and-reasoning-effort-for-cloud-sessions

**Source:** [Choose model and reasoning effort for cloud sessions](../../seeds/SEED-339-dashboard-cloud-agent-launches.md#choose-model-and-reasoning-effort-for-cloud-sessions)

## Goal and scope

Start tracked Refinement or eligible Execution in Codex Cloud with optional
model and reasoning effort. Reuse the local Codex catalog for those choices.
The saved session shows each requested setting and labels unreported opening
settings Unknown. Preserve the project pin, existing hosted admission, default
launches, local launch behavior, and terminal reopen.

## Execution context

- Story Branch Mode in the Dashboard-owned
  `codex/choose-model-and-reasoning-effort-for-cloud-sess` worktree, with
  `origin/main` as the integration target. The published Take is `0e5a002c1`.
  The scope decision and probe proof reached the story branch at `d8bffe5a5`.

## Current decisions

- On 2026-12-20 Terry authorized using the local Codex model and effort catalog
  as the Cloud offering. Use the existing local effort choices when the model
  is at Default. Leave the model or effort off the native command when the
  developer selects Default for it. Pass explicit settings directly to the
  CLI. Do not require remote discovery or substitute fallback values.
- Use the existing fresh published story pin and refresh coordinator in
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Keep the cloud workflow's single submission, attachment and policy
  restrictions, and original thread identity. Surface provider refusals and
  keep existing recovery cues when acceptance is uncertain.
- Keep requested settings in the existing saved request. The candidate Cloud
  JSON stream exposes no opening-turn settings. Show Unknown for each absent
  value. A catalog entry, CLI argument, or later thread setting cannot confirm
  the opening turn.
- Follow [ADR 0008, Dashboard architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md),
  [ADR 0002, lifecycle](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md),
  and [ADR 0005, native validation](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
  Use existing launch journeys and page objects, and typed Vitest browser
  cases for picker inputs. Follow
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests, Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).

## Decisive premises and accepted observations

- On 2026-12-20 Terry approved the hosted probes and workflow trials. The
  signed-in ChatGPT profile opened Open Dough's Default Cloud environment
  from a disposable checkout at `adec0ff9d`. CLI `0.180.0-alpha.8` supports
  both explicit flags. Installed stable `0.179.0` lacks the effort flag.
  The native Cloud picker showed GPT-6.3 Astra as current and offered medium
  for GPT-6.2 Astra.
- One benign `codex exec --cloud --json --model gpt-6.2-astra --effort medium`
  start completed and reopened by original ID with the same thread settings.
  One start each with only model, only effort, and both omitted also completed.
  In each successful run the JSON receipt recorded one thread and one turn.
  The Git evidence directory retains `cloud-{explicit,model,effort,defaults}-alpha8.log`
  with the original thread IDs and run records with literal commands.
- One start with an unavailable model emitted `thread.started`,
  `turn.started`, then `turn.failed` with a `modelNotFound` message and
  exited 1. See `cloud-refusal-alpha8.log` and its run record. An asynchronous
  failure can therefore follow initial acknowledgment. Keep the thread and
  surface that failure without sending another turn or waiting for success.
- The candidate rejects Cloud mode for `debug models` and `app-server proxy`.
  The local App Server `thread/read` returned `-32600` for the hosted probe
  ID. Local-catalog parity is a deliberate assumption. Reopen shows thread
  settings, while its JSON launch receipt has no per-turn confirmation.
- Existing default-only controlled CLI and return journeys passed in
  preparation at `b9a40bec9`. Preserve the guarded workflow, one submission,
  native refusal, and same-thread return in the focused proof below.

## Story obligations

### G1. Cloud offering discovery

Reported: slice 1 — "The native Cloud picker offered settings. The CLI rejected the Cloud forms of the programmatic catalog and App Server proxy commands."
Story clause: "Use the local Codex catalog for model and reasoning effort choices in Cloud launches, assuming the hosted account offers the same options."
Disposition: owner changed "Use the local Codex catalog for model and reasoning effort choices in Cloud launches, assuming the hosted account offers the same options."

### G2. Cloud opening-turn settings

Reported: slice 1 — "The CLI receipt confirmed one turn. Native reopen exposed thread settings, and the JSON receipt did not carry turn-correlated model or effort."
Story clause: "Show the requested settings and the host-confirmed opening-turn settings on the saved session when the developer returns."
Disposition: proved by slice 4: Cloud Refinement restart and Cloud Execution return show persisted requests and Unknown for the candidate receipt's unreported values.

## Ordered slices

### 1. Establish explicit hosted submission and refusal signals

Type: Behavior
Status: done

Proof — The authorized pairs, independent omissions, original thread reopen,
and unavailable-model control have been observed in the accepted premises.
The local-catalog decision replaces the requirement for programmatic account
discovery and shifts unreported effective values to the saved-entry proof.

### 2. Forward explicit Cloud settings and surface native refusal

Type: Behavior
Status: done

Behavior — Tracked Cloud admission permits optional model and effort while
keeping existing Git, workflow, policy, attachment and reporting guards.
The Codex CLI receives exact explicit flags before its one input. It owns
remote validation. The dialog can return on acknowledgment while an opening
`turn.failed` remains visible on the kept entry even if it arrives later.
Preserve immediate native refusal and ambiguous recovery behavior. Use the
existing machine launch record for the notice, preserving later record changes.

Proof — Cover default, model-only, effort-only and both wire choices at the
native boundary with a controlled CLI. Cover failure after acknowledgment
using the observed event sequence and reopening the same kept thread; preserve
early refusal and no automatic resubmission. Make unsupported CLI flags
visible as ordinary CLI refusal. Do not use a timer as provider acknowledgment.

Evidence — The backend launch suite and impacted local Codex test passed 542
cases. The local managed landing proof synchronizes on the relevant accepted
attempt and passed with its default timeout. The controlled Cloud refusal
stayed visible live and after reload and opened the
original thread after one submission. All 10 Cloud E2E cases passed after
integrating `6d9c60689`, including the existing hosted Take proof repair.
Evidence and exact commands are in `cloud-submission-slice-2.md` in the
checkout's Git evidence directory.

### 3. Choose Cloud model and effort in tracked launches

Type: Behavior
Status: done

Behavior — Use the existing local model and reasoning effort choices when
Cloud is selected. Each default is independent. The picker explains where its
choices come from, and Cloud remains usable with defaults when discovery fails.
Keep local controls, Cloud eligibility, and attachments behavior intact.

Proof — Use a typed catalog with Start callbacks for selection and toggling,
including independent defaults, a catalog error, and an unsupported pair after
a model change. Extend controlled Refinement with both choices and Execution
with effort only, preserving their Git/CI gates, one submission and return.
Keep the shared dialog within the file limit by extracting cohesive markup if
needed.

Evidence — The Cloud E2E suite passed 10 cases, including explicit Refinement
and effort-only Execution with the existing base-CI confirmation and published
Take. The frontend launch and Feedback Maintenance proof passed 160 cases
after integrating `7cda76e86` and reviewing the shared model and effort
feedback. See `cloud-picker-slice-3.md` and the frontend report
`vitest-2026-12-20T08-49-39.189Z-55267/vitest.json`.

### 4. See the requested settings on a saved Cloud session

Type: Behavior
Status: done

Behavior — Returning after restart shows each requested value or Default and
each unreported opening setting as Unknown. The saved entry opens the original
thread. Old records already carry the same optional request properties.

Proof — Extend the controlled return journey to test persisted explicit and
default requests against a receipt without setting fields. Keep prior local
entries and same-thread reopen intact. Complete candidate Dashboard confirmation
on the approved disposable Cloud project if both tracked workflow fixtures
can run in isolation. Use one Refinement with a pair and one eligible Execution
with effort only; confirm the original turn and the returned entry.

Evidence — The controlled Refinement return restarted the Dashboard process
against the existing store. Its entry showed both explicit requests and both
Unknown values, and reopening submitted no additional turn. The completed
Execution return showed Default and Unknown for both omitted values. All 10
Cloud E2E and 3 existing local launch-detail checks passed after authored lint
and typecheck. Exact commands are in `cloud-saved-settings-slice-4.md`.

The signed-in Open Dough CLI probes supply native evidence for the changed
settings transport. The candidate Dashboard exercises workflow admission,
publication gates and saved return on private Git fixtures. The configured
Open Dough project points at its shared `main`, so the native validation used
benign prompts from a disposable checkout for the hosted settings observation.

## Local gates

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Use checkout-bound setup, the selective formatter, authored lint before focused
checks, and Dashboard typecheck for contract changes. Run affected frontend and
backend launch suites and the cloud E2E set, with shared local launch coverage
where implicated. Use a fully awake Mac on AC under `caffeinate -s -i` for long
checks. Use the shared test conventions and default timeouts.

## Execution complete

Product advice: no change to the backlog. Codex Cloud uses the local catalog as its picker and preserves native refusals. Opening values stay Unknown until the provider reports them for the original turn.
