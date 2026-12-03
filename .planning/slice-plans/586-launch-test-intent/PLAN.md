# Express launch dialog and startup test intent through page objects

**Identity:** SEED-300#express-launch-test-intent-through-page-objects
**Source:** [Story](../../seeds/SEED-300-dashboard-test-page-objects.md#express-launch-test-intent-through-page-objects)

## Goal and scope

Make the workflow, chosen host and inputs, and observed startup answer readable
from representative surviving `e2e/launches/` cases. Each shared dialog control
has one page-object edit site. Keep the story's exact inputs, independent
accessibility and payload assertions, and causal startup and refusal evidence.

The frontend migration prerequisite is settled by the
[SEED-413 runner retirement](../../done/SEED-413_retire-legacy-dashboard-frontend-runner.json).
This work changes launch specs and their existing page objects. It excludes
product changes, unit-tier renovations, terminal interactions, settings
navigation, and broader launch coverage. Reuse existing terminal and settings
owners when the named cases pass through them.

## Current decisions

- [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  keeps workflow, host, and execution policy legible as separate choices.
  Preserve the distinction between local startup evidence and published story
  membership or preparation. Use the existing Dashboard entry
  [dashboardPage.ts](../../../dashboard/test-support/dashboardPage.ts), the
  story-card entry and dialog choices in
  [launchStoryCardPage.ts](../../../dashboard/test-support/launchStoryCardPage.ts),
  the project Start session dialog in
  [startSessionPage.ts](../../../dashboard/test-support/startSessionPage.ts),
  and scoped controls in
  [sessionDialog.ts](../../../dashboard/test-support/support/sessionDialog.ts).
  Extend those owners where repeated mechanics warrant it.
- The [North Star's direct-testability direction](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  limits shared test support to existing owners, page objects and data
  builders under its stated rules. The [Vitest/Playwright boundary](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  place the selected full launch journeys in Playwright. The
  [test boundary rule](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary)
  keeps the installed skill and Dashboard path real where each case needs them.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows).
  The case controls the action, held response and release. A page object
  locates the next control or cue. The case supplies the expected copy,
  accessible name, timing order, native request, and Git/record facts.
- Apply the [page-object](../../../.agents/skills/dough-page-objects/SKILL.md)
  and [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) conventions to the
  E2E specs selected by `intent.locations` in
  [open-dough.json](../../open-dough.json). Keep the product and host evidence
  independent of driver selectors and data construction.
- Under [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  compare a representative case before and after each slice. Record the
  repeated mechanics and edit sites removed, the combined spec and support
  footprint, and the retained independent observations. Keep the smaller useful
  change when an extraction merely moves complexity.

## Proof and local gate

The slices map the story's examples to existing browser journeys through the
Dashboard and their fixture boundaries. Each filter below is relative to the
runner's `e2e/` root. Start with the named specs and add each transitive reader
of a changed page-object operation. Record added readers and their proof
selection. For a module export or signature change, check all typed importers
and run `npm run typecheck:dashboard`. Keep default test budgets and the
existing causal waits. Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failing or flaky check.

Local gate for each slice, with the Mac fully awake on AC power:
`npm run --silent lint -- --authored && caffeinate -s -i npm run test:e2e -- '<slice filter>'`.
Check AC with `pmset -g batt` and inspect load and memory before long proof.
Use the runner's default concurrency or one worker when contention warrants
it. The named journeys use synthetic native hosts and providers. Record the
runner's verdict and selected cases together with the preserved observations.

## Ordered slices

### 1. Read the story workflow and host offer in the dialog
Type: Behavior
Status: done

Given a queued story whose installed hosts offer different preparation
policies, selecting a host exposes its offer, and reopening a kept start
shows its recorded choice. Make entry and host selection read through
`pressStoryStart` and the dialog owner. Reuse the opening/host-selection seam of
`startRefinementInCodex` where the scenario pauses before submission. Use that
combined shortcut only for a default Codex refinement with no intervening
choice or observation. Keep the fresh-read marker and release explicit when
switching hosts is itself the subject.

Proof: `launches/agent-launch-(session-choices|host-switch-fresh|codex)\.spec\.ts$`.
Preserve the Claude Code one-shot and Codex disabled-choice sequence, exact
tracking description, refusal and kept policy, the fresh and regular read
observations in the host-switch cases, and the Codex host's own persisted
defaults and session identity. Rerun the pinned-release case if its composite
shortcut changes.

Delivered: `sessionDialog.ts` owns the story launch dialog's name
(`storyLaunchDialog`), Host selection (`chooseHost`) and Start button
(`startButton`). `storyLaunchChoices.chooseHost`, `startRefinementInCodex`,
`expectStartProgress` and `reachKeptStart` read through them. The dialog name
was spelled at seven sites and the Host select at four; the four slice files
grew 577 → 593 lines for the shared operations, with every observation kept.
Proof: the slice filter plus `released-installation-preparation` (5 cases),
then the refactor's readers
`launches/agent-launch-(codex|start-taken|base-ci|preparation-phases|start-phases)\.spec\.ts$`
(7 cases), all passed. `LaunchHost` covers Claude Code and Codex only; add
Cursor when Cursor cases move to the owner. The E2E strict reporter prints no
per-test lines, so read selection from `OPEN_DOUGH_E2E_PROOF_RECORD`.

### 2. Read the chosen launch model and options
Type: Behavior
Status: done

Given a refinement or execution dialog, changing Model, Reasoning effort or
grouped options shows the selected values and starts with the corresponding
arguments. Use the existing `storyLaunchChoices` owner for repeated input
mechanics. Leave the Options disclosure explicit in cases that prove its
contents or absence, and keep the expected labels, definition order and
default values in the case.

Proof: `launches/agent-launch-(model|options-exclusive)\.spec\.ts$`.
Keep Opus/default/reset and refusal evidence, exclusive vs independent choices
and native arguments, and the reason plus default-start result for each missing
or invalid options definition.

Delivered: `storyLaunchChoices` gains `chooseEffort` and `showsNoOptions`. The
model, story-card-problems and four options-unavailable cases read through them,
and each case still writes its full explanation. The representative missing-file
check went from seven lines to one. Proof:
`launches/agent-launch-(model|options-exclusive|story-card-problems)\.spec\.ts$`
(11 cases) passed. The Start session dialog's Model and Reasoning effort
selectors in the Cursor and Codex model specs remain outside this story's cases.

### 3. Read the base CI decision before launch
Type: Behavior
Status: done

Given a passing, failed, or unreadable base CI answer, show the case's decision
to return to the draft or continue, and its effect on the start. Share the
warning's controls between the base CI specs while keeping commit, answer
shape, focus, run URL, exact wording and Back or Continue explicit.

Proof: `launches/agent-launch-base-ci(-unread)\.spec\.ts$`.
Cover automatic passage for the passing nearest result, failed-base Back and
Continue, the kept-start path, and the rate-limit and empty-list warnings.
Preserve the no-start, retained instruction and recorded-start checks.

Delivered: `sessionDialog.ts` gains `baseCiWarning(scope, state)`, which locates
the failed, running or unread warning's heading, Back and Continue. All five
base CI specs read through it and the slice 1 dialog operations. The cases keep
body wording, SHAs, run links, focus and the chosen control. Six heading
constants and five Continue labels went; the specs plus support went from
943 → 905 lines. Proof:
`launches/agent-launch-base-ci(-unread|-recheck|-adapter|-completed-history)?\.spec\.ts$`
(13 cases) passed.

### 4. Read the checkout-change warning and confirmation
Type: Behavior
Status: done

Given dirty tracked and untracked paths in the execution checkout, Start asks
for confirmation. Back retains the draft and returns focus, Cancel sends
nothing, and Continue launches with the recorded policy and existing changes.
Keep these transitions in view. Share dialog actions with the attachment
variant through the existing Start session owner and keep warning assertions,
Git contents and held acceptance outside it.

Proof: `launches/agent-launch-start-session-existing-changes(-attachments)?\.spec\.ts$`.
Preserve the exact changed-path summary, focus, draft and policy, delayed
acceptance, copied-once images and unchanged checkout contents.

Delivered: `sessionDialog.ts` gains `existingChangesWarning(scope)`, which owns
the warning's heading, Back and Continue. `openStartSession` now returns its
opening button, instruction field and the shared Start button. Both
existing-changes specs and the execution-checkout-warning, isolated-auto-land
and codex-effort warning cases read through them. The specs went from 327 to
312 lines, and the support from 334 to 353 for the owners. Proof: the slice
specs plus every `openStartSession` reader (27 cases), then the refactor's
warning readers (9 cases), all passed. About 20 specs and four support modules
still open the Start session dialog by hand. Slices 5–7 cover some of them.

### 5. Read the attachment draft through host admission
Type: Behavior
Status: done

Given an ad hoc draft with an image, the test shows which files are attached,
removed or pasted, then which ordered bytes and text or image-only request
reach the selected host. Use the existing Start session dialog and attachment
fixture seams. Move repeated UI operations into the dialog owner only where
the cases share them. Leave host-specific RPC, file and terminal observations
at the caller's boundary.

Proof: `launches/agent-launch-ad-hoc-attachments(-codex|-cursor|-continuation)?\.spec\.ts$`.
Preserve file selection, paste/removal order, the Cursor image-only admission
and input terminator, the Codex attachment request, and the continuation
attachment contract where those cases drive the changed operation.

Delivered: `openStartSession(page, project, host)` opens the dialog on a chosen
Host and returns `attach`. `sessionDialog.selectHost` is now the only Host
selection mechanism, and `hostNames` includes Cursor. All four attachment
specs and the existing-changes attachment case read through them, while host
RPC, file and terminal observations stay in the cases. Codex dialog steps went
from 10 lines to 5. `launchStoryCardPage.ts` grew to 267 lines, so the project
Start session operations moved to `startSessionPage.ts`, leaving the story card
owner at 200. Fifty importers changed only their import lines. Proof: the slice
specs, the Start session readers and a reader of each moved operation
(20 cases) passed, along with typecheck. About 30 Cursor/Codex Host selections
and three image pickers in specs outside this story remain hand-written.

### 6. Read recording, cancellation and draft editing
Type: Behavior
Status: done

Given a typed draft, recording appends the provider's completed transcript.
An explicit retry or cancellation keeps the scenario's exact draft and
provider lifetime visible. Reuse
[voicePage.ts](../../../dashboard/test-support/support/voicePage.ts) for capture
operations, with recording, the provider's held answer or refusal, retry,
cancellation and Start as distinct test actions.

Proof: `launches/session-instruction-voice(-key-failures|-provider-failures)?\.spec\.ts$`.
Keep append-once and 4,000-character boundaries, key and provider refusal
evidence, disconnect on Cancel, and the final native payload. The settings
round trip still supplies the key and returns to the draft through existing
controls.

Delivered: `voiceRecovery.startAndSettle` covers Start through the settled
acceptance. `voicePage.recordControl` is now the only Record locator. The three
voice specs use them, and each case keeps its draft text, its check that nothing
launched before Start, and Start as a separate action. The spec and support
diff was +48/−53. Proof: the three voice specs plus the terminal voice and
pending-readiness readers (18 cases) passed. The fake `claude` defaults to
`launched`, so setting that scenario on a fresh server is redundant. About 26
hand-written Start-then-settle sequences remain outside this story.

### 7. Read the touch journey with layout and focus evidence
Type: Behavior
Status: done

Given the phone Start session dialog, entering the draft and rotating to a
constrained height keeps the same draft reachable. Cancel returns focus and
sends nothing. Explicit Start shows acceptance before the resulting session.
Reuse
[touchLaunchPage.ts](../../../dashboard/test-support/touchLaunchPage.ts) and the
Start session controls. Keep viewport dimensions, actual taps and scroll,
reachability, focus, and held acceptance where the case asserts them.

Proof: `launches/agent-launch-start-session-touch\.spec\.ts$`.
Keep the focused reachability assertions, draft and focus recovery along with
the distinct acceptance and resulting-session observations.

Delivered: the touch case reads its session choices through `sessionDialog.radio`
and Start through `startButton`. It taps choices through the new
`touchLaunchPage.tapChoice`, which keeps the label lookup out of the case.
Viewports, taps, reachability, focus and the held acceptance stay in the case,
which went from 138 to 134 lines. Proof: the touch case passed.

### 8. Read the startup answer and chosen recovery
Type: Behavior
Status: done

Given a retained preparation or a responsive startup needing reconciliation,
Retry or Recheck leads to the same assignment, a precise lost-workspace
refusal, or verification in the start's own workspace. Reuse
[codexRetryPage.ts](../../../dashboard/test-support/support/codexRetryPage.ts),
[responsiveRecovery.ts](../../../dashboard/test-support/responsiveRecovery.ts)
and [acceptedAttemptPage.ts](../../../dashboard/test-support/acceptedAttemptPage.ts)
for repeated controls and cues. Keep synthetic host gates, response release,
workspace identity and external observations explicit.

Proof: `launches/(agent-launch-preparation-(codex|codex-retry|codex-recovery|cursor)|responsive-session-recovery-verification)\.spec\.ts$`.
Keep published assignment SHA and no duplicate announcement or input, the
lost-workspace refusal and no replacement, and the Recheck choices for an
own record, a same-name execution-checkout session and one-shot without a Take.

Use `dashboardPage.ts`'s Startup recovery part and remove the duplicate
`recoveryOf` aliases. For the disabled Start descriptions, give
[`describedBy`](../../../dashboard/test-support/storyCardSessionListing.ts)
the case's independently written note. Remove the case's dependency on the
product's `openSessionStartReason`.
Include `launches/(agent-launch-claude-(own-record-)?verification|responsive-session-reconciliation(-refusals)?)\.spec\.ts$`
and the other alias readers in the gate. Preserve the distinction between a
session keeping Start disabled and a reconciliation that returns the action.

The SEED-334 carryover named four uses of the preparation assignment ref.
Candidate Codex and Cursor cases read the allocation, Codex recovery deliberately
deletes the ref, and the released-installation case checks the pinned release's
literal ref. Reuse the candidate ref name from
[workspace-publication-ownership.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/workspace-publication-ownership.mjs)
for candidate Git mechanics where appropriate. Keep the observed SHA and
intentional deletion visible, and keep
[released-installation-preparation](../../../e2e/launches/released-installation-preparation.spec.ts)
as the independent tagged-install oracle.

Delivered: the `recoveryOf` aliases are gone, and their 17 readers use
`parts(page).startupRecovery`. `responsiveRecovery.ts` owns `recheckOf` and
`recheckStartup`, replacing seven Recheck locators and six inline Recheck
blocks. Four cases pass their own note to `describedBy` and no longer read
`openSessionStartReason`. Three preparation specs use
`preparationAssignmentRef`, while the released-installation case keeps its
literal ref. A one-in-35 flake in the claude-verification "held for the open
session" case came from `showPublished`. A reloaded read joined a trunk check
that began before the published advance, so it kept the earlier revision.
`showPublished` now waits for the page's reads to be answered before it
advances. The cause comes from the trace timing and has not been reproduced on
demand. Proof: the alias-reader and `showPublished` reader gate (42 cases),
20/20 repeats of that case, and the refactor's Recheck readers (16 cases) all
passed.

## Preparation observations

Both runs used this worktree at `b3d12e769` on 2026-12-03, Node 24.21.0,
the configured Playwright Chromium project, and one worker on an awake Mac
on AC power. Each had its own `OPEN_DOUGH_E2E_PROOF_RECORD` output. The strict
reporter confirmed these results.

- Slices 1–8 use the existing E2E route through the installed launch
  workflows, browser controls, synthetic host/provider responses and retained
  records. The baseline consumed the named fixture inputs and reached the
  assertions described in the slices. All 41 selected cases passed (293 s).

  ```sh
  caffeinate -s -i npm run test:e2e -- 'launches/(agent-launch-(session-choices|host-switch-fresh|model|options-exclusive|base-ci|base-ci-unread|start-session-existing-changes(-attachments)?|ad-hoc-attachments(-cursor|-codex|-continuation)?|preparation-(codex|codex-retry|codex-recovery|cursor)|start-session-touch)|responsive-session-recovery-verification|session-instruction-voice(-key-failures|-provider-failures)?)\.spec\.ts$' --workers=1
  ```

- The additional readers for slices 1 and 8 reached the host's persisted
  defaults, the Recheck outcomes with and without a listing read, and the
  disabled Start description after an announced or one-shot refinement.
  All five selected cases passed (47 s). Their remaining variants stay in
  the slice gates.

  ```sh
  caffeinate -s -i npm run test:e2e -- 'launches/(agent-launch-(codex|claude-(own-record-)?verification)|responsive-session-reconciliation(-refusals)?)\.spec\.ts$' --grep 'shared host choice|Recheck records the one session|Recheck trusts the latest own record among 1 unlisted sessions|a refinement.s announcement|a one-shot refinement publishes nothing' --workers=1
  ```

## Slice review

The provisional mixed-tier plan was realigned to the surviving E2E paths.
Refinement split launch entry from model/options and separated the base CI and
checkout-change warnings. Their answer sources and proof loops are independent.
The eight slices each start from existing caller entry points and limit changes
to one set of mechanics plus its readers, sized for the 15-minute active
budget. They accumulate small phase-specific operations on the same dialog
owners. Voice, touch and recovery retain their own lifecycle and evidence.
The review found no remaining slice-specific concern.

## Execution complete

Product advice: no change to direction or priorities. The retrospective found
that three cases no longer write the dialog name they prove. It also found that
the story's own owners and cases still spell Start or Host. Both go to the
[correction](../957-restore-launch-dialog-names/PLAN.md) for
SEED-300#restore-launch-dialog-names-and-control-owners. Several outside
follow-ups remain unowned: about 20 Start session openers, about 26
Start-then-settle sequences, and about 30 Cursor/Codex Host selections.
