# Rename Cursor to GraphBuild

**Identity:** SEED-486#rename-cursor-to-graphbuild

**Source:** [Rename Cursor to GraphBuild](../../seeds/SEED-486-rename-cursor-to-graphbuild.md#rename-cursor-to-graphbuild)

## Goal and scope

A developer using the host whose id is `cursor` sees GraphBuild. The
dashboard, the session's displayed host name, and the other words Open Dough
shows or sends for that host say GraphBuild. Checks of those words require
GraphBuild.

Leave the host id `cursor`, the `cursor/` branch namespace, and the reporting
instruction's host id in place. Leave Cursor-the-editor, the Accepted
installation wording, historical records, other stories, and vendor addresses
as the seed's scope limits say.

## Current decisions

The spoken name already has one home: `hostDescriptions.cursor.name`, read
through `hostName` in
[sessionCapabilities.ts](../../../dashboard/src/sessionCapabilities.ts).
Change that name to GraphBuild. Compose the remaining developer-facing
sentences from it. Do not add a second naming service, and do not rename the
host id.

PFE: the launch and recovery heading already uses that home. Other sentences
still spell the name themselves, including
[cursorRunnerSentence](../../../dashboard/src/cursorRunnerSessions.ts) and the
unconfirmed-stop explanation in
[stop.ts](../../../dashboard/server/hosts/cursor/stop.ts). Those copies are
the same name, so slice 2 folds them into the home.

Follow [ADR 0001 — Ubiquitous language](../../../docs/adrs/0001-ubiquitous-language-accepted.md):
Cursor in the installation vocabulary stays Cursor, as do
[ADR 0004](../../../docs/adrs/0004-client-installation-and-update-accepted.md)
and
[ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md):
the Sessions sidebar stays that concept. Its section title changes with the
host name. Do not edit the Accepted ADR sentence that still quotes today's
title.

Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
Keep the existing frontend Vitest and e2e Playwright journeys. Add no test
support wrapper. A test whose subject is the communicated name expects the
literal GraphBuild. A test about something else reads `hostName("cursor")`
instead of copying the spelling.

Fields inside the `hostDescriptions.cursor` initializer read the same name
constant as `.name`. They do not call `hostName` while that object is still
being created, and they are not a second naming service.

`cursorCannotLoadChat` stays the provisional native sentence. The ANSI fixture
"Cursor is waiting for workspace trust" stays native screen text. Neither is
this host's spoken name.

Local gate under AGENTS.md and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Verify AC and run long macOS checks fully awake under `caffeinate -s -i`.
Prefix focused proofs with `npm run --silent lint -- --authored &&`.

## Decisive premises

Observed in this preparation worktree at `c75996dab` on 2026-12-20, macOS,
Node v24.21.0, Vitest 5.1.2. The scratch edit was reverted before this plan
was written.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Startup recovery heading (slice 1) | With `hostDescriptions.cursor.name` set to GraphBuild, `npx vitest run --config dashboard/frontend.vitest.config.mts dashboard/frontend-tests/launches/startup-recovery.spec.ts -t "Cursor recovery offers Recheck"` failed. The mounted heading was "Ad hoc session · session start in GraphBuild" while the test still required Grok Build. Restoring the name left the tree clean. | Other composed readers are slice 1's search. |
| Sentences that spell the name (slice 2) | At this revision, `cursorRunnerSentence` returns "The Grok Build runner is running." and the other runner states with the same spelling. `stop.ts` explains an unconfirmed stop as "the hangup could not be delivered to the Grok Build runner", and `e2e/sessions/agent-session-cursor-stop.spec.ts` asserts that substring. Neither reads `hostName`. | The page render of those sentences is slice 2's proof. |

## Ordered slices

### 1. Show GraphBuild where the host name is already shared

Type: Behavior
Status: done

Behavior: With this host available, the developer opens it. Dashboard text
composed through `hostName` or `hostDescriptions.cursor.name`, including the
startup recovery heading and the session's displayed host name, says
GraphBuild. It does not say Grok Build or Cursor.

Until slice 2, a sentence or label that still spells the old name itself,
including "Running Grok Build sessions" and the runner and stop explanations,
may keep that spelling.

Proof: Set the shared name to GraphBuild. In
`dashboard/frontend-tests/launches/startup-recovery.spec.ts`, the Cursor
recovery heading expects "Ad hoc session · session start in GraphBuild".
Search observer words for "Grok Build". Update every reader whose text is
composed from the shared name, and run those readers. Leave a reader that
asserts a sentence not composed from the shared name for slice 2. One focused
proof starts:

`npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/frontend.vitest.config.mts dashboard/frontend-tests/launches/startup-recovery.spec.ts -t "Cursor recovery offers Recheck"`

### 2. Say GraphBuild for the runner and the sessions section

Type: Behavior
Status: done

Behavior: The runner status sentences and the Sessions sidebar section for
this host say GraphBuild. They do not say Grok Build.

Proof: Compose those sentences from `hostName("cursor")`. Update the page
objects and specs that read the section title or "The Grok Build runner".
Run `dashboard/frontend-tests/sessions/cursor-runner-sessions-ui.spec.ts` and
the e2e specs that assert those sentences. Leave stop, launch, recovery, and
model sentences for later slices. No file this slice edits starts over 250
lines.

### 3. Say GraphBuild when a stop is unconfirmed

Type: Behavior
Status: done

Behavior: The unconfirmed-stop explanation says GraphBuild. An expectation
whose subject is that explanation requires the literal GraphBuild.

Proof: Split `e2e/sessions/agent-session-cursor-stop.spec.ts` before the name
edit. Confirmed stop stays in that file: the active working session ends, and
a later confirmed stop clears a retained unconfirmed stop. Unconfirmed stop
moves to `e2e/sessions/agent-session-cursor-stop-unconfirmed.spec.ts`: the
runner cannot be reached, the session is already locally done, and the runner
still holds the session past confirmation. The several-sessions file stays.
Search the stem `agent-session-cursor-stop` in selectors and comments that
select tests, and update those. Historical finding notes stay. Keep each file
at or under 250 lines. Run the confirmed and unconfirmed stop specs.

### 4. Say GraphBuild while the first instruction is still being taken

Type: Behavior
Status: done

Behavior: The launch notice a developer reads while workspace trust or the
first instruction is still open says GraphBuild. An expectation whose subject
is that notice requires the literal GraphBuild.

Proof: Split `dashboard/backend-tests/terminals/agent-terminal-cursor-launch.spec.ts`
before the name edit. A ready screen that accepts the instruction and later
typing stays (its first three tests). A screen that is not the composer yet
moves to `dashboard/backend-tests/terminals/agent-terminal-cursor-launch-unready.spec.ts`:
trust that never becomes the composer, a screen that becomes ready, a trust
screen that becomes the arrow composer, and the long instruction on that
composer. Edit the GraphBuild sentence in
`agent-terminal-cursor-launch-wait.spec.ts` in place. Search the stem
`agent-terminal-cursor-launch` in selectors and update the ones that select
tests. Historical finding notes stay. Keep each file at or under 250 lines.
Run those three specs and `e2e/launches/cursor-startup-trust.spec.ts`.

### 5. Say GraphBuild in the model and effort choices

Type: Behavior
Status: done

Behavior: Model-catalog, verification, and reasoning-effort sentences that
name this host say GraphBuild. An expectation whose subject is that name
requires GraphBuild.

Proof: Compose them from the shared name. Catalog fields inside
`hostDescriptions.cursor` use the name constant from Current decisions. Run
the cursor model launch specs and
`e2e/launches/agent-launch-cursor-model-effort.spec.ts`. Leave recovery and
effort-family explanations for later slices.

### 6. Say GraphBuild when a launch or recovery explains this host

Type: Behavior
Status: done

Behavior: Launch and recovery explanations that name this host, other than
the runner status, the unconfirmed stop, and the still-open instruction
notice, say GraphBuild.

Proof: Compose those sentences from `hostName("cursor")`. Run the readers
that assert them, including the cursor session recovery and session-scope
specs. The native trust-screen fixture and `cursorCannotLoadChat` stay as
Current decisions say.

### 7. Say GraphBuild in the effort-family explanations

Type: Behavior
Status: done

Behavior: Developer-facing effort sentences that name this host, including
the explicit-family and ambiguous-family explanations, say GraphBuild. The
reporting instruction still records the host id `cursor`. Guidance about the
Cursor editor still says Cursor.

Proof: Compose those sentences from `hostName("cursor")`. Run
`dashboard/backend-tests/usage-history/agent-effort-selection.spec.ts` and
`dashboard/backend-tests/usage-history/agent-effort-cursor-selection.spec.ts`.
Search again for "Grok Build" and for a developer-visible "Cursor" that names
this host. Excluded hits stay: the host id, branch namespace, editor and
installation wording, historical records, other stories, vendor addresses,
the Accepted ADR sentence, the native trust-screen fixture, and
`cursorCannotLoadChat`. Run any remaining in-scope reader that search finds.

## Plan review

Slice 2 of the two-slice plan overran before proof. The remaining spoken name
is still one name, so the story stays. The remaining sentences are split by
proof loop: runner and section, unconfirmed stop, launch notice, model and
effort choices, other launch and recovery explanations, then effort-family
explanations with the closing search. Seven slices, with slice 1 done.

## Learnings

Slice 1 used 15.3 active minutes and is the story's first overrun. The implementer returned the name change and its proof at 12.6 minutes. Acceptance before the clock was paused crossed the limit. The sizing assumption that the composed-reader search and acceptance would finish inside 15 minutes was false by a few tenths. The product change is the one shared name plus the readers that already used it.

Slice 2 of the two-slice plan used 16.7 active minutes and is the second overrun. The implementer returned at 15.2 minutes with the name edit in the tree and no proof command started. The sizing assumption that every remaining sentence, both file splits, and the stop and launch proofs fit in one 15-minute slice was false. The unproven edit was reverted. The report is `slice2-report.md` in this checkout's evidence directory.

The narrowed slice 2 returned at 9.6 active minutes with the runner sentences and the section title composed through `hostName("cursor")`, and both proof commands had already passed. The clock was paused at 11.5 minutes. The section title had two production copies of that composition. The refactor pass made `runningCursorSessionsLabel` the one composer, and the frontend specs were rerun after that edit.

Slice 3 returned at 4.2 active minutes with the unconfirmed-stop explanations composed through `hostName("cursor")` and the stop spec already split. The clock was paused at 5.7 minutes. `agent-session-cursor-stop.spec.ts` was 264 lines; confirmed stop stayed and the three unconfirmed journeys moved. The launch-failed sentence in `cursorUnconfirmedStop.ts` still spells Grok Build and stays for a later slice.

Slice 4 returned with both proof commands passed and the clock paused at 9.3 minutes. `agent-terminal-cursor-launch.spec.ts` was 260 lines; the first three ready-screen tests stayed and the four not-yet-composer tests moved. No producer exists for "is still working on this session's launch prompt"; that absence check was left. The first backend run failed once in `heldOnWorkspaceTrust` before the wording assertion, with `ECONNREFUSED 127.0.0.1:20267`, while another worktree was running a broad Playwright launch and session suite. An isolated rerun of that test passed, and the retained full backend command passed 10 tests. Trust recognition was not changed.

Slice 5 returned at 8.2 active minutes and the clock was paused at 9. Catalog fields, the verification message, and the passive-status note use one `cursorName` constant defined before `hostDescriptions`. Other model and effort sentences call `hostName("cursor")`. No producer exists for the later-sessions warning. The planned commands did not run the blank-model reader or the passive-status readers; those three specs were run afterward and passed.

Slice 6 returned at 7.3 active minutes and the clock was paused at 8.6. Launch and recovery explanations that spelled the old name now call `hostName("cursor")`. The sentences a reader already asserted were observed as literal GraphBuild. The other edited sentences use that same call and had no reader whose subject was the sentence.

Slice 7 returned at 7.2 active minutes and the clock was paused at 8.2. The explicit-family, missing-family, and ambiguous-family refusals, plus `peakInputRule` and `idleWakeRule`, call `hostName("cursor")`. The three refusals were observed as literal GraphBuild. `peakInputRule` and `idleWakeRule` have no reader whose subject is the sentence. The closing search left comments, the absence-only launch sentence, machine tokens, editor and installation wording, and internal guards a developer does not see.

Story boundary: slice 1 is delivered at `580359f60af434006273e59ca67148bd6b3edab4`. Composed text already says GraphBuild. The remaining scope is the sentences that still spell the name, and the checks of those words. Continuing this story: the goal is one spoken name, and stopping after slice 1 would leave both names on screen. The next slices are one proof loop each.

## Accepted proof

Promise: dashboard text composed through `hostName` or `hostDescriptions.cursor.name`, including the startup recovery heading and the displayed host name, says GraphBuild.

- Boundary: `StartupRecovery` mounted in Vitest browser mode. Setup: `makeMe.anAcceptedAttempt.adHoc({ host: "cursor" })`. Observation: `startup-recovery.spec.ts` heading "Ad hoc session · session start in GraphBuild". Command: `npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/frontend.vitest.config.mts dashboard/frontend-tests/launches/startup-recovery.spec.ts -t "Cursor recovery offers Recheck"`. Result: pass, 1 selected, 3 skipped. Run record: `slice1-startup-recovery.log.run.json`, exitStatus 0, revision `b4052ff6790b71337eabc3cfea35cdf64ac711b0`.
- Boundary: story card, launch headings, preparation credit, and retained final-report sentence. Setup: published profile and recorded cursor sessions. Observation: those sentences equal text composed with `hostName("cursor")` in `taken-agent-profile.spec.ts`, the three cursor launch specs, `session-attribution.spec.ts`, `session-workspace-retirement-cursor.spec.ts`, and `final-report-admission.spec.ts`. Commands: the backend Vitest file and the Playwright file list in `slice1-report.md`. Result: pass. Run records: `slice1-final-report.log.run.json` and `slice1-composed-readers.log.run.json`, both exitStatus 0 at the same revision.

Refactor: none — already clean. Report: `slice1-refactor-report.md`.

Promise: the runner status sentences and the Sessions sidebar section for this host say GraphBuild.

- Boundary: runner wording and the running-sessions section, mounted in Vitest browser mode. Setup: `makeMe` cursor launch records and running-session answers. Observation: `cursor-runner-sessions-ui.spec.ts` sees "Reading the GraphBuild runner…", "The GraphBuild runner is running.", and "The GraphBuild runner cannot be reached."; both frontend specs find the section as ``Running ${hostName("cursor")} sessions``. Command: `npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/frontend.vitest.config.mts dashboard/frontend-tests/sessions/cursor-runner-sessions-ui.spec.ts dashboard/frontend-tests/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts`. Result: pass, 5 tests. Run record: `slice2-runner-ui.log.run.json`, exitStatus 0, revision `4ef01ce69a8ab35dffe56b4846ddcc45b1e75739`. The same command was rerun after `runningCursorSessionsLabel` was extracted: exit 0, 5 tests.
- Boundary: the e2e sessions and recently-done stories that read those sentences or the section. Setup: the existing cursor fixture journeys. Observation: the running, not-running, and unreachable sentences, and the divider name, compose `hostName("cursor")`. Command: the Playwright file list in `slice2-runner-report.md`. Result: pass, 19 tests. Run record: `slice2-runner-e2e.log.run.json`, exitStatus 0, same revision. Not rerun after the label extraction; no e2e path changed.

Refactor: `runningCursorSessionsLabel` is the one section-title composer. Report: `slice2-runner-refactor-report.md`.

Promise: the unconfirmed-stop explanation says GraphBuild.

- Boundary: the dashboard page and server, with the fake Cursor runner. Setup: `workingCursorTest`. The hangup journeys open a taken cursor session, then make the runner unreachable. The locally done journey marks that session done first. The still-holds journey keeps the session held past confirmation. Observation: `agent-session-cursor-stop-unconfirmed.spec.ts` requires "the hangup could not be delivered to the GraphBuild runner" and "the GraphBuild runner still holds this session", and still requires "still holds this session". The two confirmed journeys in `agent-session-cursor-stop.spec.ts` read "Session stopped." and leave `stopUnconfirmed` unset. Command: `npm run --silent lint -- --authored && caffeinate -s -i npx playwright test --config e2e/playwright.config.ts e2e/sessions/agent-session-cursor-stop.spec.ts e2e/sessions/agent-session-cursor-stop-unconfirmed.spec.ts`. Result: pass, 5 tests. Run record: `slice3-stop-e2e.log.run.json`, exitStatus 0, revision `55593fc638c4644ee0f08fcb51000c6e28ed9b74`.

Refactor: skipped. The two explanations call `hostName("cursor")`, and the split follows the settled seam. The only new repetition is the one-line `closeOpenTerminal` helper in each stop spec; extracting it would add a test-support wrapper. Report: none.

Promise: the launch notice a developer reads while workspace trust is still open says GraphBuild.

- Boundary: the dashboard server launch answer and the kept cursor record, through the fake Cursor client. Setup: `installFakeCursor` on a trust screen and `withInstructedCursor` in boundary mode. `heldOnWorkspaceTrust` ends the launch wait. Observation: `agent-terminal-cursor-launch-wait.spec.ts` requires the literal "GraphBuild is waiting for workspace trust. Answer the workspace trust prompt in this session's terminal to deliver the first input." on the launch answer and the kept first input, which stays uncertain until the terminal answer. Command: `npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/terminals/agent-terminal-cursor-launch.spec.ts dashboard/backend-tests/terminals/agent-terminal-cursor-launch-unready.spec.ts dashboard/backend-tests/terminals/agent-terminal-cursor-launch-wait.spec.ts`. Result: pass, 10 tests. Run record: `slice4-launch-backend.log.run.json`, exitStatus 0, revision `f916d8a0688fddf38d166a1f37d4e0f1090f7a88`.
- Boundary: rendered Start, Startup recovery, and the taken session entry. Setup: `openProjectLaunch` for Open Dough on host cursor, draft "Explain the dashboard", trust screen, then `endLaunchWait`. Observation: `cursor-startup-trust.spec.ts` requires that same literal sentence on `.start-session-answer`, Startup recovery, and the session entry. Command: `npm run --silent lint -- --authored && caffeinate -s -i npx playwright test --config e2e/playwright.config.ts e2e/launches/cursor-startup-trust.spec.ts`. Result: pass, 1 test. Run record: `slice4-launch-trust.log.run.json`, exitStatus 0, same revision.

Refactor: skipped. The trust explanation is the one constant `cursorWorkspaceTrustExplanation`, composed from `hostName("cursor")`. The launch-spec split follows the settled seam. Report: none.

Promise: model-catalog, verification, and reasoning-effort sentences that name this host say GraphBuild.

- Boundary: dashboard server launch-settings admission through the fake Cursor client. Setup: `makeMe.aLaunchRequest.adHoc({ host: "cursor" })` and `installFakeCursor`. Observation: `agent-launch-cursor-model-verification.spec.ts` requires the literal "GraphBuild model choices could not be verified" sentences for an unsuccessful listing and for no recognizable models; `agent-launch-cursor-model-admission.spec.ts` requires "GraphBuild reasoning effort must be one of low, medium, high, xhigh." and "The selected GraphBuild model is no longer available. Choose another model or use your GraphBuild setting." Command: `npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/launches/agent-launch-cursor-model-verification.spec.ts dashboard/backend-tests/launches/agent-launch-cursor-model-admission.spec.ts`. Result: pass, 7 tests. Run record: `slice5-model-backend.log.run.json`, exitStatus 0, revision `6ef311ae8032c3a3ae5f8dcf076859802be3b1d6`.
- Boundary: the rendered Start dialog for a cursor launch. Setup: `publishCommittedOrigin` and `openProjectLaunch` or `pressStoryStart` on host cursor, with the fake model list. Observation: `agent-launch-cursor-model.spec.ts` requires "Default (your GraphBuild setting)", "GraphBuild starts with your current GraphBuild model setting.", and the unreadable-catalog sentence; `agent-launch-cursor-model-verification.spec.ts` requires the sign-in verification sentence; `agent-launch-cursor-model-effort.spec.ts` requires "Use your GraphBuild setting". Command: `npm run --silent lint -- --authored && caffeinate -s -i npx playwright test --config e2e/playwright.config.ts e2e/launches/agent-launch-cursor-model.spec.ts e2e/launches/agent-launch-cursor-model-verification.spec.ts e2e/launches/agent-launch-cursor-model-effort.spec.ts`. Result: pass, 5 tests. Run record: `slice5-model-e2e.log.run.json`, exitStatus 0, same revision.
- Boundary: the blank-model refusal and the passive-status note. Setup: the existing ad-hoc cursor launch and cursor session journeys. Observation: `agent-launch-ad-hoc-cursor.spec.ts` requires the literal blank-model GraphBuild sentence; `cursor-session-recovery.spec.ts` and `agent-session-cursor.spec.ts` require "Activity unknown: GraphBuild has no passive status for this session". Command: `npm run --silent lint -- --authored && caffeinate -s -i npx playwright test --config e2e/playwright.config.ts e2e/launches/agent-launch-ad-hoc-cursor.spec.ts e2e/sessions/cursor-session-recovery.spec.ts e2e/sessions/agent-session-cursor.spec.ts`. Result: pass, 12 tests. Run record: `slice5-model-readers.log.run.json`, exitStatus 0, same revision.

Refactor: skipped. `cursorName` is the catalog constant `.name` already uses, and `hostName` still reads that name. The repeated "your … setting" phrase already lived in the dialog and in admission; folding it into one helper would cross those two boundaries. Report: none.

Promise: launch and recovery explanations that name this host say GraphBuild.

- Boundary: the dashboard page and server, with the fake Cursor client. Setup: a held cursor session, then recover or open the terminal. Observation: `cursor-session-scope-continuation.spec.ts` requires "The GraphBuild configuration saved for this session is missing or cannot be read" and "not continued with your shared GraphBuild configuration"; `cursor-session-recovery-stops.spec.ts` requires "The GraphBuild runner on this machine could not be reached. No agent was started."; `cursor-session-recovery-wait.spec.ts` requires "GraphBuild did not show it took the instruction in time." Command: `npm run --silent lint -- --authored && caffeinate -s -i npx playwright test --config e2e/playwright.config.ts e2e/sessions/cursor-session-scope-continuation.spec.ts e2e/sessions/cursor-session-scope-noninterference.spec.ts e2e/sessions/cursor-session-recovery.spec.ts e2e/sessions/cursor-session-recovery-wait.spec.ts e2e/sessions/cursor-session-recovery-stops.spec.ts e2e/sessions/cursor-session-recovery-restart.spec.ts e2e/sessions/cursor-session-recovery-replacement.spec.ts`. Result: pass, 14 tests. Run record: `slice6-recovery.log.run.json`, exitStatus 0, revision `7460847849787cecc24f81d7b5e7544e02f9c8d3`.
- Boundary: launch admission, the launch-wait answer, and the unconfirmed-stop replacement. Setup: the existing fake Cursor journeys. Observation: `agent-launch-cursor-model-admission.spec.ts` requires "GraphBuild's current configuration could not be copied"; `agent-terminal-cursor-launch-wait.spec.ts` requires the instruction-timeout sentence; `cursorUnconfirmedStop.ts`, reached from `agent-session-cursor-stop-unconfirmed.spec.ts`, requires "Launch failed: The GraphBuild runner on this machine could not be reached. No agent was started." Command: the Vitest and Playwright command in `slice6-recovery-report.md`. Result: pass, 8 Vitest tests and 3 Playwright tests. Run record: `slice6-recovery-readers.log.run.json`, exitStatus 0, same revision.

Refactor: skipped. Each explanation calls `hostName("cursor")`. Folding those different refusals into one helper would mix launch, recovery, and admission. Report: none.

Promise: developer-facing effort sentences that name this host say GraphBuild.

- Boundary: the effort CLI over the dashboard server report. Setup: the retained-usage `home` fixture. The two refusals send `--host cursor` with no family, and `--host cursor --task SEED-0#absent`. The ambiguous case writes two `family` transcripts under different roots. Observation: `agent-effort-selection.spec.ts` requires "Choose an explicit GraphBuild --family SESSION" and "GraphBuild requires explicit --family"; `agent-effort-cursor-selection.spec.ts` requires "GraphBuild family is ambiguous". Command: `npm run --silent lint -- --authored && caffeinate -s -i npx vitest run --config dashboard/backend.vitest.config.mts dashboard/backend-tests/usage-history/agent-effort-selection.spec.ts dashboard/backend-tests/usage-history/agent-effort-cursor-selection.spec.ts`. Result: pass, 10 tests. Run record: `slice7-effort.log.run.json`, exitStatus 0, revision `27dae3659ca2427711a976ac05327fa7ef6de497`.

Refactor: skipped. Each sentence calls `hostName("cursor")`. Folding those different refusals into one helper would mix them. `peakInputRule` and `idleWakeRule` use that same call and have no reader. Report: none.

## Story obligations

### G1. Session row host text is not asserted
Reported: slice 1 — "No whole-text reader asserts a cursor session row's `.session-entry-host`."
Story clause: "The dashboard and the session's displayed host name say GraphBuild."
Disposition: proved by slice 1: startup-recovery.spec.ts heading "Ad hoc session · session start in GraphBuild"; taken-agent-profile.spec.ts scan line and mark equal hostName("cursor"); SessionEntry.tsx renders hostName(record.session.host) on .session-entry-host with no other spelling.

### G2. Launches directory was not run as a directory
Reported: slice 1 — "dashboard/frontend-tests/launches/ was not run as a directory."
Story clause: "The dashboard and the session's displayed host name say GraphBuild."
Disposition: no user cost "The dashboard, the session's displayed host name, and the other words Open Dough shows or sends for that host say GraphBuild": the filtered recovery test observed the heading, and the skipped tests in that file do not assert this host's composed name.

## Execution

- Mode: story-branch. Replanning permission: existing planning authority preserved.
- Checkout: `/Users/terryyin/git/open-dough/.worktrees/rename-cursor-to-graphbuild`, branch `cursor/rename-cursor-to-graphbuild`, created for this story.
- Published claim `b4052ff6790b71337eabc3cfea35cdf64ac711b0`. Accepted slice 1 increment `580359f60af434006273e59ca67148bd6b3edab4`. Accepted replan increment `4ef01ce69a8ab35dffe56b4846ddcc45b1e75739`. Accepted slice 2 increment `55593fc638c4644ee0f08fcb51000c6e28ed9b74`. Accepted slice 3 increment `f916d8a0688fddf38d166a1f37d4e0f1090f7a88`. Accepted slice 4 increment `6ef311ae8032c3a3ae5f8dcf076859802be3b1d6`. Accepted slice 5 increment `7460847849787cecc24f81d7b5e7544e02f9c8d3`. Accepted slice 6 increment `27dae3659ca2427711a976ac05327fa7ef6de497`. Accepted slice 7 increment `1dc4758df82982de8f3c508a3a91f63aab58e0f4` on `origin/cursor/rename-cursor-to-graphbuild`. Starting revision `da65bf8cd90429466990cee57743e175b42843e0`. Integration target `origin/main`.
- Ordinary publication target is the remote execution branch. Slice 1's delivery attached this coordinator's observer of that branch, and the replan reused it. The claim itself stayed unobserved.

## Execution complete

Product advice: no change. The spoken name is GraphBuild through `hostName`, the host id stays `cursor`, and the excluded editor, installation, historical, and reporting texts were left. `peakInputRule` and `idleWakeRule` use that same name and have no reader.
