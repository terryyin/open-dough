# Share startup protection with the selected story actions

**Identity:** SEED-416#share-startup-protection-with-the-selected-story-actions

**Source:** [Share startup protection with the selected story actions](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#share-startup-protection-with-the-selected-story-actions)

## Source and provenance

This plan is a bounded retrospective correction of
Resume the selected Taken story from the toolbar
(`008fc91cb:.planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md`)
(SEED-416#resume-the-selected-taken-story-from-the-toolbar). It was
executed under
plan 907
(`008fc91cb:.planning/slice-plans/907-resume-the-selected-taken-story-from-the-toolbar/PLAN.md`).
The commits reviewed were `d4e78f09` (Take), then `b6d0cc19`, `bf89668d`,
`0d0ce0cd`, `b746ea1a`, `ce02d0be`, `393ad74d`, `3e7d745f` and `520ddcb5`.
The outcome retrospective on 30 November 2026 reviewed checkout HEAD
`520ddcb57` and found F1–F4. Each finding was rechecked against that HEAD
before this plan was written (see Current findings).

## Goal and scope

A developer who selects a Taken story while it starts on this machine finds
every control in the Selected story actions group unavailable and described
by the card's startup status. That includes Open terminal. The row's Start
execution reads the same launch answer as the card. Mounted cases prove the
row's protection and the row after a successful resume.

Excluded: the order and alignment of the group, a visible form of the
kept-start note, and convergence with the Backlog and Review changes
siblings' parallel owners. These belong to the story wrap-up and sibling
reconciliation. Card behavior, gating rules and launch workflows do not
change.

## Current findings

- **F1 — Open terminal ignores startup protection.**
  `SelectedStoryActions.tsx` renders the row's Open terminal
  (`DashboardActionButton` keyed by `sessionKey`) with no startup gate and
  no description. Protection is written separately for each control:
  - `SelectedKeptStart.tsx` adds `ids.status` to its reasons by hand.
  - `SelectedStoryActions.tsx` computes `starting` and passes
    `StartSession`'s `protectedBy` prop through `TakenStoryFollowUp`.
  - Open terminal has neither.

  Before plan 907, the card's `StartupFrame` (`StoryCard.tsx`, a
  `<fieldset disabled>` providing `ProtectedFrameReason`) protected the
  card's Open terminal.

  Observed at `520ddcb57`: a scratch `mountBoardFrame` case answered one
  owned running execution attempt and one open Claude session for the same
  Taken story. The card showed "Starting…", while the row's Open terminal
  was visible and enabled. The case failed at `toBeDisabled`.
- **F2 — two rules for the launch answer.** `StoryCardLaunches.tsx`
  `attemptOf` adds the rule that a publication recording stop keeps its
  failed answer (`publicationRecordingStopped`). `storyStartGate.attemptOf`
  returns nothing for a startup in need of reconciliation, and
  `SelectedKeptStart.tsx` reads only the gate.

  Observed at `520ddcb57`: a scratch mounted case kept an execution start
  and answered a published attempt that ended failed with reason
  `unrecorded`. Both builders exist:
  `anAcceptedAttempt.published(...).ended(...)` and
  `aMachineAnswer.keepingStarts(...).answeringAttempts(...)`. The card
  showed `Launch failed: <explanation>`. The row's Start execution was
  disabled with an empty accessible description.
- **F3 — no mounted proof of the row after a successful resume.**
  `selected-taken-kept-start.spec.ts` case 4 moves the selection away
  before the resumed session is listed. Only E2E `agent-launch-start-taken`
  caught slice 7's duplicate-key regression.

  Observed at `520ddcb57`: a scratch case used case 4's machine (accept,
  `read`, `waitForChange`) and kept the story selected. It resumed, then
  answered the launched attempt and its open session. The case passed: the
  row offered Open terminal and no Start execution or Follow up. With
  `TakenStoryFollowUp`'s key temporarily set to `taken.identity`, the same
  case failed because Start execution stayed in the document. The product
  edit was reverted.
- **F4 — stale E2E title.** `e2e/launches/agent-launch-start-taken.spec.ts:33`
  is still named "a Taken card offers Start with the words while this
  machine keeps a start…". The test's body asserts that the card offers no
  Start and that the selected story's row offers it.

All scratch specs and product edits were removed. The checkout was clean
afterwards.

## Preserved promises and constraints

- The seed examples of the source story still hold, as proved by plan 907's
  mounted and E2E cases.
- While the story starts, the row's kept Start and Follow up stay
  unavailable and described by the card's startup status. Their other
  reasons stay: open session, unread evidence, and the card's answer.
- With no startup, Open terminal behaves as it does now: it opens the
  newest attachable session, its focus returns as before, and it is keyed
  by its session.
- Every current card answer and card protection stays. Outside a protected
  frame, as with Recently done and the project Start session, nothing is
  added.
- The row's sibling controls keep distinct React keys.
- [ADR 0008, Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts):
  the row reads the selection through `useStorySelection` and writes none.
- North Star:
  - [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
    Mount `ConfiguredDashboard` through the existing `mountBoardFrame` and
    compose state with the existing MakeMe steps. Add no test-support
    wrapper.
  - [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
- Keep touched files at or under the project's 250-line check
  (`StoryCard.tsx` 225, `StartSession.tsx` 230, `StoryCardLaunches.tsx` 217
  at `520ddcb57`).

## Current decisions

- **One startup-protection owner for story controls.** Move the card's
  `StartupFrame` out of `StoryCard.tsx` into a shared module beside
  `protectedFrame.ts`. Wrap the Selected story actions group in it with the
  story's startup reason (`storyReasonIds(identity).status` while
  `storyStartupOf` reports a startup). The group keeps its accessible name
  "Selected story actions" and its current layout. Row controls take the
  frame's disabled state and read `useFrameDescription`:
  - `DashboardActionButton` reads it, so Open terminal is described.
  - `StartSession` reads it in place of its `protectedBy` prop. Remove the
    prop and the `starting` computation from `TakenStoryFollowUp` and
    `SelectedStoryActions`.
  - `SelectedKeptStart` stops adding `ids.status` by hand, because
    `StartLaunch` already reads the frame.

  `StartSession` reading the frame also describes the card's session
  Follow up, which is already inside the card's disabled frame. This
  follows the stated contract in `protectedFrame.ts`.
- **One answer rule.** Move the recording-stop override from
  `StoryCardLaunches.attemptOf` into `storyStartGate.attemptOf`. The card
  and `SelectedKeptStart` then both read the gate's answer.
- **Sibling dependency (constraint, not a promise).** The Backlog sibling
  ([plan 904](../904-start-the-selected-backlog-story-from-the-toolbar/PLAN.md),
  branch `claude/start-the-selected-backlog-story-from-the-toolba`, head
  `0972ee9ad` when reviewed) creates its own `SelectedStoryActions.tsx` and
  `storyStartGate.ts`. It adds `storyStartupReason` in `protectedFrame.ts`
  and folds `publicationRecordingStopped` into its gate. If it lands on
  trunk before this correction executes, the execution reconciles onto the
  sibling's owners for the startup reason, the gate and the row group. It
  adds no second owner. The observable proof below stays the same. Before
  each slice, check `git log` on `origin/main` for these files.

## Ordered slices

### 1. Every selected story action takes the story's startup protection

Type: Behavior
Status: done
Estimate: 15 active minutes

The Selected story actions group gets one startup frame. Open terminal,
the kept Start execution and the whole-story Follow up take its disabled
state and description. Remove the per-control protection described under
Current decisions.

Proof: add a mounted case to
`dashboard/frontend-tests/launches/selected-taken-terminal.spec.ts`. Use an
owned running execution attempt and an attachable open session of the
same Taken story, the composition observed above. Then:

- the row's Open terminal is disabled and its accessible description
  matches the card's "Starting…" status; and
- once the attempt is answered as launched and no longer running, Open
  terminal is enabled again.

Observe the case fail at `toBeDisabled` before the product change. Rerun
`selected-taken-terminal`, `selected-taken-kept-start` and
`selected-taken-follow-up`, including the existing startup case in each.
Also rerun the card startup readers: `story-card-startup`,
`startup-recovery`, `startup-recovery-reads`, `responsive-story-startup`,
`responsive-unattached-startup` and `follow-up-availability`. Typecheck the dashboard.

Delivered:

- `StartupFrame.tsx` now owns the frame. Its class is `startup-frame`, and
  it imports `agent-launch.css` itself. `DashboardActionButton` and
  `StartSession` (through `useFrameReason`) read the frame.
  `useFrameDescription` lists each id once, because the kept Start's
  description already holds the startup status when it passes through
  `DashboardActionButton`.
- Learning: an attempt answered as launched and no longer running keeps the
  story `reconciling` until a published snapshot read. The row stays
  protected then, as the card does. So the new case ends the startup by
  answering only the open session.
- `frontend-tests/navigation/changing-board-machine.ts` stands in for the
  machine service whose answer a case changes. It is not a mount wrapper.
  The new case and kept-start case 4 use it. Slice 2's resume case reuses
  it.
- Proof on the refactored candidate (load 16–19):
  - Red at `toBeDisabled` before the product change.
  - The focused command passed: 9 files, 33 tests.
  - `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e` passed.
  - The whole dashboard-frontend group passed: 336 files, 976 tests. It
    ran on the candidate before the refactor. The refactor renamed the CSS
    class and moved test setup, and the focused readers reran green.

### 2. The row's Start reads the card's answer, and the row is proved after a resume

Type: Behavior
Status: done
Estimate: 12 active minutes

Move the recording-stop rule into `storyStartGate.attemptOf` and delete the
card's local override. Then make the two test-only changes:

- Add F3's mounted case to `selected-taken-kept-start.spec.ts`. Name it for
  the behavior: after a resume succeeds while the story stays selected, the
  row offers Open terminal and no Start execution or Follow up.
- Rename the test at `e2e/launches/agent-launch-start-taken.spec.ts:33` to
  describe the selected Taken story's row Start. Its body stays the same.

Proof:

- Add a mounted case to `selected-taken-kept-start.spec.ts` for a kept
  execution start and a published attempt that failed with reason
  `unrecorded`. The card shows `Launch failed: <explanation>`. The row's
  Start execution is disabled, and its accessible description contains the
  explanation. Observe it fail before the gate change.
- Observe the F3 case fail with `TakenStoryFollowUp`'s key temporarily set
  to `taken.identity`, then revert the key.
- Rerun the remaining `selected-taken-kept-start` cases and the card launch
  readers from slice 1. Replay the E2E launch tests below:
  - `agent-launch-start-taken` (the renamed test);
  - `agent-launch-publication-receipt-failure`, the card's recording-stop
    proof; and
  - `agent-launch-base-ci`.

  Keep the E2E assertions that the row offers no Start after the launch
  and after a reload.

Delivered:

- `storyStartGate.attemptOf` keeps a recording stop's failed answer for
  its workflow. The card reads the gate and has no local rule.
- `selected-taken-kept-start.spec.ts` would have exceeded 250 lines. So
  `selected-taken-resume.spec.ts` now holds what a resume brings to the
  row and the card: the recording-stop case, the case after a resume, and
  the refused-resume case, moved unchanged. The focused filter includes
  `resume`.
- Learning: after a resume succeeds, the story stays `reconciling` until a
  published read, as in slice 1. So the case after a resume asserts that
  Open terminal is visible, not that it is enabled. It still fails with the
  shared key.
- Proof on the refactored candidate (load 7–18):
  - The recording-stop case was red at `toHaveAccessibleDescription`. The
    case after a resume was red at `not.toBeInTheDocument` with the
    shared key, and the key was reverted.
  - The focused frontend command passed: 10 files, 35 tests.
  - The card gate readers passed: 4 files, 18 tests.
  - The E2E `agent-launch-start-taken`, `agent-launch-base-ci` and
    `agent-launch-publication-receipt-failure` passed 6/6.
  - `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e` passed.

## Execution complete

Product advice: no change. Both slices meet F1–F4. A story launched or
resumed from the row stays reconciling until a published read, as its card
does. So the row's Open terminal comes back with the card's controls, and
the row adds no rule of its own. Convergence with the Backlog (plan 904)
and Review changes siblings' parallel row owners stays with story wrap-up
and sibling reconciliation, as this plan's scope excludes it.

## Proof and local gate

Run from the checkout root. Run long checks on a fully awake Mac on AC
under `caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md). Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for test failures and carry the link into any delegation or repair handoff.
A delegated focused proof begins with `npm run --silent lint -- --authored &&`.
Apply MakeMe and the selected page-object rules before test edits. Keep
the default test timeouts.

Focused commands (shell line wraps are for readability):

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- '(selected-taken-(terminal|kept-start|follow-up|resume)|follow-up-availability|story-card-startup|startup-recovery(-reads)?|responsive-(story|unattached)-startup)\.spec\.ts$' --reporter=line
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- --workers=1 --reporter=line \
  launches/agent-launch-start-taken.spec.ts launches/agent-launch-base-ci.spec.ts \
  launches/agent-launch-publication-receipt-failure.spec.ts
```

`StartupFrame` and `StartSession` are shared paths with many readers, as the
plan 907 slice 4 CI repair showed. So after slice 1, run the whole
dashboard-frontend group locally. Also run `npm run typecheck:dashboard`
and `npx tsc --noEmit -p e2e`. Run the post-change refactor on each slice
before publication. Hosted CI runs the full groups.

| Finding | Owning slice | Observation |
| --- | --- | --- |
| F1 one startup owner, Open terminal protected | 1 | Mounted red, then green, on the row's Open terminal; existing kept Start and Follow up startup cases |
| F2 one answer rule | 2 | Mounted recording-stop row description; E2E card receipt-failure replay |
| F3 row after a successful resume | 2 | Mounted case red with the shared key |
| F4 test title | 2 | Renamed E2E test passes unchanged |

## Decisive premises

Observations used checkout HEAD `520ddcb57` on macOS with Node 24.21.0 and
Vitest browser Chromium, on 30 November 2026. All scratch specs and product
edits were disposable and were removed.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| The frame can compose a startup and an attachable open session of the same Taken story, and the row's Open terminal is then unprotected (slice 1) | A scratch `frontend-tests/launches` spec used `mountBoardFrame` with `aMachineAnswer.answeringAttempts(owned running executing attempt).observingOpen(record)`. It selected the story through `boardReading.selectStory` and asserted `selectedStoryAction("Open terminal")` was disabled. Command: `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR npm run test:dashboard:frontend -- '<scratch>\.spec\.ts$' --reporter=line` | The card showed "Starting…". Open terminal was visible and enabled, so the case failed at `toBeDisabled`. |
| The frame can compose a recording stop beside a kept execution start, and the row's Start lacks the card's answer (slice 2) | A scratch spec used `keepingStarts(kept).answeringAttempts(anAttemptObservation.of(anAcceptedAttempt.executing(...).published(rev).ended({kind:"failed",reason:"unrecorded",explanation})).owned(true).running(false))` | The card showed `Launch failed: <explanation>`. The row's Start execution was disabled with an empty accessible description, so the case failed at `toHaveAccessibleDescription`. |
| A mounted case with the story still selected catches the duplicate-key regression (slice 2) | The scratch spec reused case 4's machine (accept, `read`, `waitForChange`): resume, then answer the launched attempt and an open session. It ran once as-is and once with `TakenStoryFollowUp` keyed `taken.identity` | It passed as-is. With the shared key it failed at `not.toBeInTheDocument` for the row's Start execution. |

## Preparation review

Slice-plan refinement was not needed. There are two slices with separate
owners. Slice 1 changes the protection owner. Slice 2 changes the answer
rule, and its test-only additions use the same spec and the same E2E
journey. No slice-specific concern remains beyond the sibling
reconciliation constraint recorded under Current decisions. That
constraint changes where the owners live, not the proof.
