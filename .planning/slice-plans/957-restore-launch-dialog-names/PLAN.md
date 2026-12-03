# Restore launch dialog names and finish their control owners

**Identity:** SEED-300#restore-launch-dialog-names-and-control-owners
**Source:** [Story](../../seeds/SEED-300-dashboard-test-page-objects.md#restore-launch-dialog-names-and-control-owners)

## Provenance

This retrospective correction follows
[SEED-300#express-launch-test-intent-through-page-objects](https://github.com/terryyin/open-dough/blob/595126811a8605998a02dab2b015871a48edaeaf/.planning/seeds/SEED-300-dashboard-test-page-objects.md#express-launch-test-intent-through-page-objects),
whose plan is recoverable at `595126811:.planning/slice-plans/586-launch-test-intent/PLAN.md` and whose reviewed commits run from
`a540e39f` to `d92196a2` above the Take `5c724d666`. Its plan decision says
the case supplies the expected copy, accessible name, timing order, native
request and Git or record facts. Its goal is one page-object edit site per
shared dialog control.

## Current findings

- Three cases no longer write the dialog name they expect. In two of them the
  name following the Host is the behavior under proof.
  - `agent-launch-host-switch-fresh.spec.ts` (story case) and
    `agent-launch-session-choices.spec.ts` now take the name from
    `sessionDialog.chooseHost`, which spells it from `hostNames`.
  - `agent-launch-ad-hoc-attachments-codex.spec.ts` dropped
    `toHaveAccessibleName("Start a session in Open Dough in Codex")`.
  - `agent-launch-codex.spec.ts` keeps the pattern to follow: it calls
    `chooseHost`, then asserts the name.
- The story's own owners and cases still spell the Start button or the Host
  selection.
  - Support modules: `installedStoryCardPage.ts`,
    `responsiveRecovery.ts` (`startExecution`, on an unnamed dialog),
    `support/voiceRecovery.ts` and `support/voicePage.ts`.
  - Slice cases: `agent-launch-codex-effort.spec.ts`,
    `agent-launch-execution-checkout-warning.spec.ts`,
    `agent-launch-preparation-codex.spec.ts`, and the Start session case in
    `agent-launch-host-switch-fresh.spec.ts`.
- `support/sessionDialog.ts`'s header still describes the Backlog card, the
  origin's trunk and a session choice. The file now mixes origin Git
  (`originMain`), opening the board (`openBacklog`) and the launch dialog's
  controls: name, Host, Start, and the base CI and existing-changes warnings.
- Residue:
  - `BaseCiWarningState` is exported, but nothing outside its module reads it.
  - `storyLaunchChoices(dialog).chooseHost(workflow, host)` asks for a
    workflow its dialog already fixes.
  - `startAndSettle`, a general Start-to-settled-acceptance operation, lives in
    the voice module `voiceRecovery.ts`.

## Preserved promises and constraints

Every observation the launch story kept stays in its case. Most of this
correction moves locating mechanics into owners; slice 1 adds name
assertions. Keep the expected dialog names, copy, focus, draft, native
payloads, Git facts, held acceptance and timing order in the cases. Apply the
[page-object](../../../.agents/skills/dough-page-objects/SKILL.md) and
[MakeMe](../../../.agents/skills/dough-makeme/SKILL.md) conventions to E2E
specs and the support they consume. Keep every file at or under 250 lines.
Use default timeouts and never `test.slow()`. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failing or flaky check.

## Proof and local gate

Each slice's gate runs, with the Mac awake on AC power:
`npm run --silent lint -- --authored && OPEN_DOUGH_E2E_PROOF_RECORD=<record> caffeinate -s -i npm run test:e2e -- '<slice filter>'`.
The strict reporter prints no per-test lines, so read the selected cases from
the proof record. Add every transitive reader of a changed page-object
operation to the filter. For an export or signature change, also run
`npm run typecheck:dashboard`.

## Ordered slices

### 1. Write the expected dialog name in each case that proves it
Type: Behavior
Status: done

Given a launch dialog whose Host changes, each case asserts the dialog's exact
accessible name after the change. The case keeps using `chooseHost` or
`openStartSession`, as `agent-launch-codex.spec.ts` does.

Proof: `launches/agent-launch-(host-switch-fresh|session-choices|ad-hoc-attachments-codex)\.spec\.ts$`.
Each case's proof record shows it asserting "Start refinement in Codex",
"Start refinement in Claude Code" or "Start a session in Open Dough in Codex".

Proof result: the gate selected 4 cases, all passed; each case finds the
dialog by role and asserts its literal name. `chooseHost` still returns the
dialog for `launchStoryCardPage.ts` and `startProgressPage.ts`.

### 2. Give the launch dialog controls their own owner
Type: Structure
Status: done

Move the launch dialog name, Host selection, Start button and both warnings
out of `sessionDialog.ts` into one launch-dialog owner, and give each module a
header that names its single responsibility. Move `startAndSettle` next to
`openStartSession` in `startSessionPage.ts`. Remove the unused
`BaseCiWarningState` export and the redundant workflow argument of
`storyLaunchChoices(dialog).chooseHost`. Behavior stays the same; importers
change only their imports or the call that dropped its argument.

Proof: `npm run typecheck:dashboard`, then each moved or changed operation's
readers: `launches/(agent-launch-(session-choices|host-switch-fresh|codex|base-ci.*|start-session-existing-changes.*|execution-checkout-warning|codex-effort|start-session-isolated-auto-land)|session-instruction-voice.*)\.spec\.ts$`.
Add any other importer that typecheck names.

Proof result: lint, typecheck and 51 cases passed, adding the
`storyLaunchChoices` readers (`options.*`, `model`, `story-card-problems`).
The launch dialog's controls now live in `support/launchDialog.ts`; what
remained of `sessionDialog.ts` (`BoardOrigin`, `originMain`, `openBacklog`)
became `support/originBacklog.ts`. `storyLaunchChoices(dialog).chooseHost`
selects the Host inside its dialog through `selectHost`, which takes a page
or a dialog. Importers whose only change is an import path rest on typecheck.

### 3. Read Start and Host through the owner in the story's remaining sites
Type: Behavior
Status: done

Given the support modules and slice cases listed in the findings, Start and
Host selection read through the launch-dialog owner. Each case keeps its
expected name, copy and observations. `startExecution` finds the dialog by its
name.

Proof: the readers of `installedStoryCardPage`, `responsiveRecovery.startExecution`,
`voiceRecovery` and `voicePage` operations, plus
`launches/agent-launch-(codex-effort|execution-checkout-warning|preparation-codex|host-switch-fresh)\.spec\.ts$`.
Name each added reader from a grep of importers.

Proof result: lint, typecheck and 57 cases passed across 24 spec files,
including the readers of `installedStoryBoard().open`, the six
`startExecution` responsive-session specs and the voice specs.
`startExecution` finds "Start execution in Claude Code"; all its callers keep
the default Host.

## Execution complete

Product advice: no change to priorities. The retrospective found one in-scope
Start spelling left at `agent-launch-codex.spec.ts:126` and routed it to
correction [SEED-300#route-codex-launch-start-through-owner](../958-route-codex-launch-start/PLAN.md).
