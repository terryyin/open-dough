# Own E2E launch controls in the active dialog

**Identity:** SEED-300#own-e2e-launch-controls-in-context

**Source:** [Own E2E launch controls in the active dialog](../../seeds/SEED-300-dashboard-test-page-objects.md#own-e2e-launch-controls-in-context)

## Goal and scope

Dashboard E2E maintainers read a launch as actions on the dialog opened by
the current page, and change a shared launch control in one page object.
One launch dialog page object serves story workflows and project-level Start
session. The opening action supplies the context: story workflow or project,
and the selected Host. The object locates the dialog as Host changes and owns
Start, Host, model and effort, the draft, attachments and the base CI and
existing-changes warnings.

Included: the launch support in `dashboard/test-support/` and every `e2e/`
workflow that presses the dialog's Start or observes its state. Excluded:
`dashboard/frontend-tests/`, which belongs to the SEED-413 renovation, and
product code. Each journey keeps its meaningful assertions, including exact
dialog names where the name is the contract.

## Key examples and proof ownership

| Example and observable result | Owner and maintained observation |
| --- | --- |
| A story test opens refinement, chooses Codex, fills the draft and presses Start through one dialog object; it still checks the exact `Start refinement in Codex` name and the first-input outcome. | Slice 3 migrates the Codex preparation journeys; the object comes from Slice 1. `agent-launch-preparation-codex.spec.ts` keeps its name and first-input assertions. |
| A project test opens Start session, sets Cursor model and effort through the same object, presses Start and observes the session in the responsive or terminal journey. | Slices 4 and 5. `agent-launch-cursor-model-effort.spec.ts`, `responsive-session-start.spec.ts` and `agent-terminal-cursor-launch-page.spec.ts` keep their outcome assertions. |
| A test that observes when Start is enabled gets that state from the dialog object. | Slice 1 adds the observation. The migrating slice of each spec that reads it uses it, for example `agent-launch-start-session-failed.spec.ts` (Slice 4). |
| Changing how tests find the shared Start control is one edit to the owner. | Slice 8. A search of `e2e/` and `dashboard/test-support/` finds the dialog Start lookup only in the owner, and the deleted standalone helpers have no importers. |

## Current decisions

- Both product dialogs render through `dashboard/src/LaunchDialog.tsx`, named
  by heading: `Start <workflow> in <Host>` (`StartLaunch.tsx`) and
  `Start a session in <project> in <Host>` (`StartSessionDialog.tsx`). The
  object derives its locator from that context. Choosing a Host through the
  object updates the context, so later actions find the renamed dialog.
- Extend the existing owner instead of adding a parallel one. Consolidate
  `support/launchDialog.ts`, the dialog parts of `startSessionPage.ts` and the
  `LaunchDialog` class in `storyColumnsBoard.ts` into one launch dialog page
  object. Opening actions (`openStartSession`, the story card's Start press
  in `storyCardControls.ts`, `storyColumnsBoard.openStartDialog` and
  `launchStoryCardPage.ts`) return it. Tests receive the object from those
  calls and construct none.
- Methods are named for user actions and observations: for example
  `chooseHost`, `chooseModel`, `chooseEffort`, `fillDraft`, `attach`,
  `start`, a Start-enabled observation, and `showsName(expected)` with the
  expected name supplied by the test. Actions return the object the user then
  faces. Start leaves the dialog-closure check to the scenario, or to the
  existing `startAndSettle`.
- Non-exact Start lookups target either the dialog's Start or another
  control such as `Start session in <project>` or a story card's
  `Start <workflow>`. Route each to the owner of the control it targets.
  Leave lookups of other controls alone unless they press the dialog's Start.
- Until Slice 8, the old free functions in `support/launchDialog.ts` and
  `startSessionPage.ts` stay as interim forwards to the object for specs not
  yet migrated. Slice 8 deletes them.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  permits page objects in test support. Consolidation removes the duplicated
  helpers and adds no wrapper outside the page object. Apply the installed
  [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
  convention for fluent hand-offs.
- No file expected to change is over the 250-line limit; the largest is
  `storyColumnsBoard.ts` at 173 lines. Re-check `wc -l` on each edited file
  at each slice, because the consolidated object must also stay under it.
  If it does not, split it along the story and project contexts.

## Decisive premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| The `dashboard/frontend-tests/` suite does not consume the launch support. | `tsc -p dashboard/tsconfig.frontend-tests.json --noEmit` | At `032e80108`, scratch-moved `support/launchDialog.ts`, `startSessionPage.ts` and `storyColumnsBoard.ts` out of the workspace and ran the frontend-tests check and `tsc -b dashboard/tsconfig.json`; then restored them. | The frontend-tests check passed with 0 errors. The node project failed in 56 `e2e/` specs and 14 test-support files, the consumer set this plan migrates. |
| The focused E2E route runs locally in this workspace. | The Story launches command below | At `032e80108`, on AC power with load about 6: `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- --workers=1 --reporter=line agent-launch-ad-hoc.spec.ts agent-launch-base-ci.spec.ts` | 6 passed in 46 s, covering a project and a story dialog. |
| The affected specs are green before the change. | Every slice's focused command | Hosted CI `ci.yml` passed on `main` at `993bf6977`. `git diff 993bf6977 032e80108 -- e2e dashboard/test-support dashboard/src` is empty. | Baseline green; a focused failure after an edit belongs to that slice unless the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md) attributes it otherwise. |
| `npm run typecheck:dashboard` checks `e2e/` and `dashboard/test-support/`. | Each slice's Typecheck | `dashboard/tsconfig.node.json` includes `test-support` and `../e2e`. The check passed at `032e80108` in 40 s. | Settled. |

## Slices

### 1. One launch dialog object behind the existing opening actions

Type: Structure
Status: done
Estimate: 15 active minutes

Build the consolidated page object and its context-aware locator, and make
the opening actions return it. Migrate test-support callers:
`keptStartJourney.ts`, `launchStoryCardPage.ts`, `installedStoryCardPage.ts`,
`responsiveRecovery.ts`, `feedbackMaintenanceDuePage.ts`,
`storyColumnsPage.ts`, `snapshotButtons.ts` and the `support/` files that
press Start: `adHocTerminalStartup.ts`, `cursorSessionReading.ts`,
`cursorSessionRecovery.ts`, `cursorUnconfirmedStop.ts`,
`fileFollowUpPage.ts`, `sessionFollowUpPage.ts`, `startProgressPage.ts`,
`startedAdHocSession.ts`, `startedSessionTerminal.ts`, `voicePage.ts` and
`voiceRecovery.ts`. Old free functions forward to the object for the specs
not yet migrated.

Enables: Slices 2–7 migrate specs onto the object.

Proof: Typecheck, then the **Shared support** command below. These specs reach
the migrated support files without importing the dialog helpers directly.

Learnings: `LaunchDialog` in `support/launchDialog.ts` is the owner; project
launches open through `openProjectLaunch` (`startSessionPage.ts`), story
launches through `pressStoryStart`, `openStartDialog` and
`startRefinementInCodex`. `openStartSession` keeps its old `{ start, submit }`
shape as an interim forward. `draftField` and `baseCiProceed` stay free
exports for now; `baseCiProceed(page)` is page-wide on purpose because
`storyColumnsPage` filters the dialog with it. `fileFollowUpPage`,
`sessionFollowUpPage` and `voicePage` take a dialog from their specs, so they
migrate with those specs. Proof: s1-typecheck-c, s1-e2e-a (32 passed),
r1-typecheck-a, r1-e2e-a (15 passed) in the checkout's evidence folder.

### 2. Story launches with base CI and checkout warnings use the object

Type: Structure
Status: done
Estimate: 15 active minutes

Migrate `agent-launch-base-ci*.spec.ts` (5), `agent-launch-execution-checkout-warning`,
`agent-launch-start-taken`, `agent-launch-start-dependencies`,
`agent-launch-start-codex`, `agent-launch-start-cursor` and
`agent-launch-host-switch-fresh`. Base CI and existing-changes warnings are
used through the object.

Proof: Typecheck, then **Story launches** with those files.

Learnings: a kept start opens through `pressKeptStart(takenCard)`
(`keptStartJourney.ts`); `pressStoryStart(card, workflow, host)` takes the
Host a kept start reopens in. A no-warning check after the dialog is hidden
is redundant: `launch.expectHidden()` after Start already proves no warning
held the start. Proof: s2-typecheck-1, s2-e2e-1 (22 passed), s2-e2e-2,
r2-e2e-1.

### 3. Story preparation and card launches use the object

Type: Structure
Status: done
Estimate: 15 active minutes

Migrate `agent-launch-preparation-*.spec.ts` (4),
`agent-launch-story-card*.spec.ts` (3), `agent-launch-story-attachments`,
`agent-launch-session-choices` and `agent-launch-model`. Keep the exact
`Start refinement in Codex` name check and the first-input outcomes.

Proof: Typecheck, then **Story launches** with those files.

Learnings: `-preparation-codex-recovery`, `-preparation-phases` and
`-story-card-workspace` use no dialog control and stay unchanged. The
story-card specs open through `installedStoryBoard.open`
(`installedStoryCardPage.ts`), whose old shape and touch Start move to
Slice 5 with every `open()` caller (G7). Proof: s3-typecheck-1,
s3-e2e-1 (11 passed).

### 4. Project Start session launches use the object

Type: Structure
Status: done
Estimate: 15 active minutes

Migrate `agent-launch-start-session-*.spec.ts` (10), `cursor-startup-trust`
and `feedback-maintenance-due-row`. Read Start's enabled state through the
object where a spec observes it.

Proof: Typecheck, then **Story launches** with those files.

Learnings: `LaunchDialog.tapStart()` is the one touch Start;
`openProjectLaunch(page, project, host, using)` opens by `"mouse"` or
`"touch"`, the vocabulary `installedStoryBoard.open` shares. None of these
specs observes Start's enabled state (Slice 3 proved `expectStartEnabled`).
`launchDialog.ts` is at 240 of 250 lines, so further object growth needs the
split along story and project contexts. Proof: s4-typecheck-1, s4-e2e-1
(21 passed), r4-typecheck-1.

### 5. Ad-hoc, Host-option and responsive launches use the object

Type: Structure
Status: done
Estimate: 15 active minutes

Make `installedStoryBoard.open` (`installedStoryCardPage.ts`) hand over
the `LaunchDialog`, give the object the touch Start its touch mode uses, and
migrate every `open()` caller together, including
`agent-launch-story-card.spec.ts`, `-story-card-problems` and
`-story-card-open-session` (G7). Migrate `agent-launch-ad-hoc*.spec.ts` (11), `agent-launch-codex*.spec.ts`
(4) and `agent-launch-cursor-model*.spec.ts` (3). Replace local helpers such
as `chooseLuna` in `agent-launch-codex-model.spec.ts` with object calls, and
keep the chosen values visible in the test.

Proof: Typecheck, then **Story launches** with those files.

Learnings: one-shot is `launch.choose("Tracking", "One-shot")`. A locator
built from `launch.dialog` before `chooseHost` no longer finds the renamed
dialog, so derived parts are read after the Host change. `startAndSettle`
still accepts the old `{ dialog, submit }` shape for the voice specs'
`openStartSession` sites (Slice 6). Proof: s5-typecheck-4, s5-e2e-1 (31
passed), s5-e2e-2 (39 passed), s5-e2e-3 (3 passed); after the refactor pass,
r5-typecheck-1, r5-e2e-2 and c5-e2e-1 (codex-model, 3 passed). The
refactor pass reintroduced `chooseLuna`; the coordinator kept only the
listing check as `expectNativeModelsListed` so each test shows its chosen
model and effort, as this slice requires. `LaunchDialog.dialog` is named by
the current Host, so anything built from it, such as
`storyLaunchChoices(launch.dialog)`, is built after the last `chooseHost`.

### 6. Responsive and voice launches use the object

Type: Structure
Status: done
Estimate: 10 active minutes

Migrate `responsive-session-*.spec.ts` (6) and
`session-instruction-voice*.spec.ts` (3).

Proof: Typecheck, then **Story launches** with those files.

Learnings: `startAndSettle` takes only the object; voice support
(`voicePage.ts`, `voiceRecovery.ts`) and `responsiveStart.expectSubmitted`
take it too. The Follow up dialogs (`fileFollowUpPage.ts`,
`sessionFollowUpPage.ts` and their callers in `intent/`, `review/`,
`stories/` and `launches/agent-launch-follow-up-session`) still press the
project dialog's Start themselves; Slice 7 now owns that family. Proof:
s6-typecheck-1, s6-e2e-1 (31 passed, all 11 responsive-session specs),
r6-e2e-1 (voice specs after the refactor pass, 9 passed).

### 7. Follow up and remaining workflows use the object

Type: Structure
Status: done
Estimate: 15 active minutes

Make `support/fileFollowUpPage.ts` and `support/sessionFollowUpPage.ts`
press Start through the `LaunchDialog` their opening action hands over, and
migrate their callers (`reviewChangesDiffs.ts`, `diffLineFollowUpPage.ts`,
`intentStoryPage.ts`; specs in `intent/`, `review/`, `stories/` and
`launches/agent-launch-follow-up-session`). Migrate the remaining files from
the Typecheck consumer list and the Start search, in `configuration/` (2),
`sessions/` (7), `stories/` (3) and `terminals/` (8), so no spec or support
file outside `support/launchDialog.ts` still calls an interim forward.

Proof: Typecheck, then **Remaining** with the migrated files.

Learnings: the Follow up dialogs are project-context launch dialogs;
`fileFollowUpDialog(page, project)` hands over the object and
`openSelectedDoneFollowUp` returns it. A page-rooted locator inside
`filter({ hasNot })` cannot become the object's dialog-rooted one, so the
close-or-Continue wait is `LaunchDialog.closesOrOffersProceed()`. No spec or
other support calls an interim forward now; only `launchStoryCardPage.ts`
(`storyLaunchChoices`, `instructionField`) and `startSessionPage.ts`
(`startSessionField`) still use them, inside definitions Slice 8 removes.
`support/launchDialog.ts` is at 247 lines. Proof: s7-typecheck-3,
s7-e2e-1 (36 passed), s7-e2e-2 (13 passed), r7-typecheck-1, r7-e2e-1
(6 passed).

### 8. The standalone helpers retire

Type: Structure
Status: done
Estimate: 15 active minutes

Delete the interim forwards, the standalone Start helper and the replaced
`LaunchDialog` class. Fold `storyLaunchChoices` (`launchStoryCardPage.ts`),
which duplicates the object's model and effort controls, into the object;
anything built from `launch.dialog` is built after the last `chooseHost`.
Search for `name: "Start"`, `/^Start`, `startButton`, `storyLaunchDialog`
and `startSessionDialog` in `e2e/` and `dashboard/test-support/`. Only the
owner may locate the dialog's Start. The old helper names must have no hits.

Proof: Typecheck, then **Remaining** with the changed files, and the
search result. Then run **Every affected spec** once.

Learnings: `LaunchDialog.options` (`support/launchOptions.ts`) replaces
`storyLaunchChoices`, reading the dialog fresh on each call;
`showsModels` and `cancel` live on the object. The search leaves only
other controls: the story card's `/^Start /`, the project row's
`/^Start session$/` text, `/^Starting a session in /` progress and
`/^Start session in /`. **Every affected spec** ran 630 tests in 17.9 min
(629 passed). `feedback-maintenance-due-row.spec.ts` failed once because
its revision poll did not wait for the due check's later read; it now
waits for the sessions answer's row (`answeredRow`), 30 of 30 under
parallel pressure. Proof: s8-typecheck-2, s8-e2e-1 (26 passed),
s8-e2e-all, s8-fix-typecheck, s8-fix-pressure-after; after the refactor pass
(`LaunchOptions.show()`, one `groupRadio`), r8-typecheck-2 and r8-e2e (19
passed); the coordinator gave the object its `host` field for the two
remaining raw Host reads, c8-host (5 passed).

## Execution complete

Product advice: no change. The launch dialog object owns Start, Host, model,
effort, Options, the draft, attachments and both warnings across story,
project and Follow up launches, and no old helper name remains. Assertions
were reshaped onto the object; only three post-hidden no-warning checks
were dropped as redundant. Two specs (`story-dependencies`,
`sessions-sidebar-keyboard`) still find the dialog by its exact name to
Cancel or check it is shown; they never press Start, so the story's rule
leaves them, and a later page-object pass may route them through the
opening action. Process review is deferred into wrap-up with Intent
Coverage, since this story rewrote test assertions.

## Story obligations

### G1. Object base CI and existing-changes warnings without consumers yet (first reported in slice 1)
Reported: slice 1 — "showsName, expectStartEnabled, chooseEffort, the object's attach, and its base CI and existing-changes warnings have no consumers yet, so only typecheck covers them."
Story clause: "Expose pressing Start as a method on that object, alongside the other shared controls that belong to the dialog, such as Host, model and effort, the draft, and attachments."
Disposition: proved by slice 2: `launch.baseCiWarning("failed"|"running"|"unread")` in agent-launch-base-ci, -base-ci-adapter, -base-ci-recheck, -base-ci-completed-history and -base-ci-unread specs; `launch.existingChangesWarning()` in agent-launch-execution-checkout-warning.spec.ts (runs s2-e2e-1, s2-e2e-2, r2-e2e-1)

### G4. Object showsName and attach without consumers yet (first reported in slice 1)
Reported: slice 1 — "showsName, expectStartEnabled, chooseEffort, the object's attach, and its base CI and existing-changes warnings have no consumers yet, so only typecheck covers them."
Story clause: "Expose pressing Start as a method on that object, alongside the other shared controls that belong to the dialog, such as Host, model and effort, the draft, and attachments."
Disposition: proved by slice 3: `showsName` with exact names in agent-launch-session-choices, -preparation-codex (`Start refinement in Codex`), -preparation-cursor and -story-attachments; `attach` in agent-launch-story-attachments.spec.ts, whose Attached images list and first input carry both images (run s3-e2e-1)

### G5. Object expectStartEnabled without consumers yet (first reported in slice 1)
Reported: slice 1 — "showsName, expectStartEnabled, chooseEffort, the object's attach, and its base CI and existing-changes warnings have no consumers yet, so only typecheck covers them."
Story clause: "Expose pressing Start as a method on that object, alongside the other shared controls that belong to the dialog, such as Host, model and effort, the draft, and attachments."
Disposition: proved by slice 3: `launch.expectStartEnabled(true/false)` in agent-launch-session-choices.spec.ts (run s3-e2e-1)

### G6. Object chooseEffort without consumers yet (first reported in slice 1)
Reported: slice 1 — "showsName, expectStartEnabled, chooseEffort, the object's attach, and its base CI and existing-changes warnings have no consumers yet, so only typecheck covers them."
Story clause: "Expose pressing Start as a method on that object, alongside the other shared controls that belong to the dialog, such as Host, model and effort, the draft, and attachments."
Disposition: proved by slice 3: `chooseEffort("low")` observed through the kept `effort: "low"` in agent-launch-preparation-codex.spec.ts (run s3-e2e-1)

### G2. Responsive specs edited but not run (first reported in slice 1)
Reported: slice 1 — "Five of the six responsive-session specs that got the one-argument startExecution edit were not run."
Story clause: "Preserve each journey's meaningful assertions"
Disposition: proved by slice 6: all 11 `responsive-session-*` specs passed in run s6-e2e-1, including the five edited in slice 1 without a run

### G3. Interim forwards and old openStartSession shape (first reported in slice 1)
Reported: slice 1 — "openStartSession keeps its old shape, because its start locator field clashes with the object's start() action; old free functions forward to the object."
Story clause: "Consolidate the existing launch support in `dashboard/test-support/`, including the standalone Start helper"
Disposition: proved by slice 8: the interim forwards, `openStartSession` and `storyLaunchChoices` are deleted; the Slice 8 search finds no old helper names and the dialog's Start located only in `LaunchDialog` (report slice-8-report.md; runs s8-typecheck-2, s8-e2e-1, s8-e2e-all with 629 of 630 passed and the one flaky failure repaired in s8-fix-pressure-after, 30 passed)

### G7. Story-card launches still open through the old shape (first reported in slice 3)
Reported: slice 3 — "agent-launch-story-card, -story-card-problems and -story-card-open-session still press Start through installedStoryBoard.open, which still returns the old { dialog, instruction, chooseOneShot, submit } shape; its touch mode taps Start, and LaunchDialog has no way to tap Start yet."
Story clause: "migrate surviving `e2e/` workflows that press Start or observe its state"
Disposition: proved by slice 5: `installedStoryBoard.open` hands over the `LaunchDialog`; agent-launch-story-card (touch `tapStart`, mouse `start`, `expectHidden`, sent instruction), -story-card-problems (touch, `chooseEffort("max")`, `tapStart`, uncertain-launch text) and -story-card-open-session (`expectShown`, `start`, refusal text) pass (runs s5-e2e-1, s5-e2e-3)

## Local verification

Use a fully awake Mac on AC power (`pmset -g batt` should say `AC Power`)
and run long checks under `caffeinate -s -i`, with Bash 5 first on `PATH`.
Follow the [test instructions](../../../AGENTS.md#test-automation) and the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply the selected MakeMe and page-object conventions before editing test
sources. Run `npm ci` once in a fresh worktree, because a partial install
breaks specs.

**Typecheck**

```sh
npm run --silent lint -- --authored && npm run --silent typecheck:dashboard
```

**Shared support**

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- --reporter=line agent-launch-preparation-kept.spec.ts agent-launch-story-card.spec.ts responsive-session-recovery-verification.spec.ts feedback-maintenance-due-row.spec.ts agent-terminal-keyboard.spec.ts cursor-session-recovery-wait.spec.ts recently-done-follow-up.spec.ts agent-launch-ad-hoc-terminal.spec.ts session-instruction-voice.spec.ts
```

**Story launches** and **Remaining** use the same command, with that
slice's spec files in place of the list.

**Every affected spec** (Slice 8) passes the `e2e/` directories that hold
the migrated files: `launches configuration intent review sessions stories
terminals`. A shared page object changes what these journeys meet, so the
whole directories run once before publication. CI reruns them after
publication.

## Concern evidence

Refinement not needed: each slice is one cohesive family migration with its
own focused proof, the plan holds eight slices (Slice 6 split the old Slice 7 when the Follow up family across `intent/` surfaced), and no cross-slice special
cases arise because every family uses the same object. This review found no
remaining slice-specific concern. The interim forwards are an accepted
trade-off named with Slice 8, which removes them.
