# Give reviewers more room to inspect changes

**Identity:** SEED-456#streamline-review-changes
**Source:** [Give reviewers more room to inspect changes](../../seeds/SEED-456-streamline-review-changes.md#streamline-review-changes)

## Goal and scope

Developers on the Dashboard's Review changes page see more of a story's
changed files and diffs, with story actions and navigation in the toolbar.
The seed's Scope and Key examples are the complete promise. In summary:

- The toolbar on Review changes starts with Back to Board, has no Review changes
  button, and its Recent stories names no selected story.
- Mark as reviewed and Reviewed in the toolbar have the same size, icon-above-label
  layout, and alignment as the other toolbar buttons, and keep their red or quiet
  treatment. This applies on the Board too.
- A selected story's review header has no “Selected story” label and no Notes
  or Follow up beside its title. The agent, the comparison's reading or failure
  state, and the details eye sit after the status and identifier. The header
  has no comparison name or changed-file count; Story Home shows the count.
- The file sidebar's Home row ends at the same height as the Purpose and Proof
  tab row.

Exclusions: the Board's toolbar arrangement, the whole-project review's
“Whole project” wording and heading, and the scope and comparison choices,
which [Choose review scope in one dropdown](../../seeds/SEED-456-streamline-review-changes.md#unify-review-scope-selection)
owns.

## Architectural direction

- [Architectural North Star › Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  test-support changes stay in page objects. `reviewChangesComparison.ts`,
  `sidePanelPages.ts`, `intentReviewChangesPage.ts` and `back-to-board-page.ts`
  change their locators and expectations; no new wrapper.
- [Architectural North Star › Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new and changed cases act directly, without new `act` wrapping.
- [Dashboard UX/UI North Star › Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent):
  slice 5 keeps the first sidebar row as Home, Intent only, Changes only.
  Slice 4 keeps Home as the story overview with its comparison intact, now
  also stating the changed-file count.
- ADR 0008 keeps Dashboard actions as the selected story's action row. The
  plan moves the story's Notes and Follow up there and does not change domain
  meaning.

## Outside-in proof

| Promise (key example) | Owner | Observation |
| --- | --- | --- |
| Review changes toolbar: Back to Board first, no Review changes, Recent stories without the story title (accessible name still names it) | Slice 1 | Cases in `dashboard/frontend-tests/review/back-to-board-story-review.spec.ts` and `review-changes-current-scope.spec.ts` assert the order of the toolbar's buttons and the absence of Review changes |
| Back to Board returns to the Board, where Review changes shows again and takes the keyboard | Slice 1 | Existing `back-to-board-story-review.spec.ts` cases (keyboard, 390 px tap, read-in-flight and failed-read cases), with `back-to-board-page.ts` locating Back to Board in Dashboard actions |
| Whole-project review also starts with Back to Board and hides Review changes | Slice 1 | Case in `review-changes-project-intent.spec.ts` |
| Mark as reviewed and Reviewed match the toolbar's other buttons in height and top edge, keeping their colour treatment | Slice 2 | Case in `dashboard/frontend-tests/stories/recently-done-review-toolbar-mount.spec.ts` comparing bounding boxes with Notes, and its computed background as the problem colour |
| Story header: no visible “Selected story” label, no Notes or Follow up beside the title; the region keeps its accessible name | Slice 3 | Case in `dashboard/frontend-tests/intent/intent-done-story-page.tsx` consumers (done-story header spec) asserting the header's text and buttons; `e2e/intent/intent-story-changes.spec.ts` updated from its crumb expectation |
| Agent, reading or failure state, and details eye on the status/identifier row | Slice 4 | `intent-story-compare-page.ts` summary group asserted inside the status row; existing Retry and details-eye cases keep passing through the moved group |
| No comparison name or count in the header; Story Home states the current comparison's count, which follows a session choice | Slice 4 | `reviewChangesComparison.ts` `expectSummaryCounts` reads Story Home; `sidePanelPages.ts` `expectSessionChosen` and its e2e journeys; a header case asserting no “changed file” text |
| Sidebar Home row and Purpose/Proof tab row bottoms align | Slice 5 | Layout case comparing the two rows' bottom edges at the default and 390 px widths |

## Slices

### 1. Review changes' toolbar leads with Back to Board

Type: Behavior
Status: done

Behavior: On the Review changes page (story or whole project), the toolbar
reads Back to Board, Recent stories, then the story's actions, and Start
session at the right end. Review changes does not show. With a story selected,
Recent stories shows only its name; its accessible name and tooltip still name
the story. Pressing Back to Board shows the Board, where Review changes shows
again and takes the keyboard as today.

Approach: `configuredDashboardContent.tsx` already holds
`backToBoard.returnToBoard`; pass it to `DashboardActions`, which renders Back
to Board first in its leading actions while `perspective === "intent"` and
omits `ReviewChanges` there. Remove `<BackToBoard />` from `IntentHeader.tsx`
and the header grid rules in `back-to-board.css`. In
`recentStoriesControl.tsx`, show `recent-stories-scope` only for the
whole-project scope. Keep the narrow-page icon-with-tooltip behavior of Back to
Board.

Proof: focused cases above. Update `back-to-board-page.ts` and
`intentReviewChangesPage.ts` locators to Dashboard actions. Run the consumer
trace with terms `Back to Board`, `review-return`, `recent-stories-scope`,
`Review changes`.

Accepted proof: `expectReviewToolbar` in `back-to-board-page.ts`, observed by
its own cases in `back-to-board-story-review.spec.ts` (story) and
`review-changes-project-intent.spec.ts` (whole project); the story case lives
only there, not in `review-changes-current-scope.spec.ts`.
`intent-bookmark-scope-label.spec.ts` now asserts no visible story title.
Focused runs: 39 frontend specs and 58 e2e specs from the consumer trace passed.

### 2. Toolbar Mark as reviewed sits like the other toolbar buttons

Type: Behavior
Status: done

Behavior: A selected Done story's toolbar Mark as reviewed is red, as tall as
Notes, with its icon above its label and its top aligned with Notes; after
marking, Reviewed sits the same way. Session blocks' Mark as reviewed is
unchanged.

Approach: in `ReviewStateControl.tsx` and `story-review-state.css`, give the
icon variant the toolbar's `frame-button` / `dashboard-action` layout while
keeping `story-review-state-needed` and `-reviewed` colours. The holder's
`flex-wrap` and absolute status must not change its height.

Proof: bounding-box case above, in the touch and default widths the spec
already uses. Consumer trace terms `story-review-state`, `Mark as reviewed`,
`start-launch-button`.

Accepted proof: the default frontend instance has a coarse pointer, where the
old button was already 44 px tall, so the desktop case lives in the
fine-pointer `recently-done-review-toolbar-desktop.spec.ts` (listed in
`desktopSpecs`); it failed on the old code at 31.6 px against Notes' 50 px.
The phone touch case in `recently-done-review-state-mount.spec.ts` checks the
same alignment, where the old button wrapped to a second row.

### 3. A story's review header drops the label and title-side actions

Type: Behavior
Status: done

Behavior: A selected story's review header shows the gray status and identifier,
then the title alone: no “Selected story” label, no Notes or Follow up beside
the title. The toolbar's Notes and Follow up remain. The header region keeps its
“Selected story” accessible name; the whole-project header keeps “Project
Intent”.

Approach: in `IntentHeader.tsx`, render the crumb only without a story, and
remove `StoryNotes` and `StoryComparisonFollowUp` from the title line. Delete
`StoryComparisonFollowUp` from `StoryAnchoredFollowUp.tsx` if no other caller
remains, with its now-unused CSS and tests.

Proof: header case above; update `intentStoryPage.ts` `crumb` and
`e2e/intent/intent-story-changes.spec.ts`. Consumer trace terms
`intent-story-crumb`, `StoryComparisonFollowUp`, `inDashboardActions`, and the
title-line Notes names in `storyNotesNames.ts`.

Accepted proof: the header case in `intent-story-comparison-bar.spec.ts`
failed before the change; Notes specs now open the toolbar's Notes, which
still carries the unreadable-notes warning (`story-notes-control.spec.ts`).
`StoryNotesControl` lost its title-side form. Slice 6 owns the comparison
Follow up plumbing this leaves unreached.

CI repair (run 46850578190): removing the title line left the comparison row
flush against the title; `intent-page.css` restores the gap, proved by
`intent-home-activation-scope.spec.ts`.

### 4. Comparison state joins the status row; Story Home counts changed files

Type: Behavior
Status: done

Behavior: For a selected story with a compared comparison, the status row reads
status, identifier, agent, then the details eye; while reading or failed, the
compact state with Retry sits there instead. The header names no comparison and
no count. Story Home shows “N changed files” for the current comparison above
its tabs, and choosing one session changes it to that session's count.

Approach: `IntentHeader.tsx` renders the summary group (`Comparison summary`)
in `intent-story-meta`; `IntentComparisonBar.tsx` keeps the leading toggle and
choices and the details disclosure. Replace `comparisonSummaryName` with a
count function used by `IntentStoryEvidence.tsx`, fed the shown comparison from
`StorySummary`. Keep both files under 250 lines.

Proof: cases above; `expectSummaryCounts` reads Story Home instead of the
summary group. Run the e2e specs that use `expectSessionChosen` or
`intentReviewComparison` (consumer trace lists them). Consumer trace terms
`Comparison summary`, `changed file`, `comparisonSummaryName`,
`intent-comparison-bar-name`, `expectSummaryCounts`.

Accepted proof: the status-row case in `intent-story-comparison-bar.spec.ts`
places the `Comparison summary` group, which also renders the reading and
failed states, on the identifier's row; `expectIntentAt` and e2e
`expectHomeCounts` (renamed from `expectSummaryCounts`) read Story Home's
count, following a session choice. Focused runs: 79 frontend and 42 e2e specs.

### 5. Sidebar Home row aligns with the Purpose and Proof tabs

Type: Behavior
Status: done

Behavior: With files shown, the file sidebar's Home / Intent only / Changes
only row and the reading pane's Purpose and Proof tab row end at the same
height, at default and 390 px widths where both show.

Narrowed during execution: Story Home's tabs sit below its changed-file count
(slice 4's recorded decision), so one sidebar row height cannot also match
them; the story promises the Purpose and Proof row only.

Approach: size `files-sidebar-actions.css`'s row to the tab row's height
through a shared custom property instead of independent paddings.

Proof: layout case comparing the two rows' bottom edges (within 1 px), in the
Intent story layout spec family that already measures the file sidebar.

Accepted proof: `intent-files-actions-alignment-desktop.spec.ts` (fine-pointer
instance, in `desktopSpecs`) failed before the change with the Files row 9 px
above the tab row at 1280 and 390 px; `--intent-tab-row-end` in
`intent-tabs.css` now sizes both.

### 6. Retire the unreached story-comparison follow-up path

Type: Structure
Status: done

Slice 3 removes `StoryComparisonFollowUp`, the only sender of a story
Follow up's `source.story.comparison` (found at slice 3's start). Remove what
then has no caller: the comparison target in `StoryFollowUpSession`, the
“Comparison: …” item in `followUpContext.ts`, the comparison branch of
`storyFollowUpMessage.ts`, `admitStoryComparison` in `followUpAdmission.ts`,
and the specs that only exercise them, such as
`agent-launch-follow-up-landed-comparison-admission.spec.ts`. File and line
Follow ups keep their comparison.

Proof: consumer trace with terms `source.story.comparison`,
`admitStoryComparison`, `Comparison:`; the remaining story, file and line
Follow up specs pass (frontend and backend).

Accepted proof: no sender of `source.story.comparison` remained outside the
deleted spec's test data; follow-up targets are now files throughout
(`reviewedFollowUpFile`). Typecheck, 19 backend, 8 frontend and 4 e2e
follow-up specs passed.

## Execution complete

Product advice: The delivered review page fits the near-future direction of
making a story's intent reviewable in context. Two layout gaps remain, and
[Line up Back to Board and the Files row on every pointer](../../seeds/SEED-456-streamline-review-changes.md#align-review-toolbar-and-panel-rows)
corrects them: on coarse pointers the Files row ends about 3 px off the tab
row, and Back to Board sits shorter than the toolbar actions beside it. The
whole-comparison Follow up was retired as the story directed; watch whether
reviewers miss asking an agent about a whole comparison. Choose review scope in
one dropdown is in progress elsewhere and edits the same comparison bar and
header, so whichever lands second must reconcile with the other.

## Decisive premises

| Premise | Consuming operation | Observation (form and profile) | When | Result |
| --- | --- | --- | --- | --- |
| The toolbar's Mark as reviewed is shorter than Notes and lays its icon beside its label | Slice 2 | Headless Chromium screenshot of the production Dashboard (`http://127.0.0.1:4173`), Done story SEED-455#tidy-the-board-toolbar, Review changes, 1280 and 1600 px | 2026-12-02, production at `ca86f06` | Confirmed: red inline button about half Notes' height, top-aligned |
| The sidebar Home row and the tab row end at different heights | Slice 5 | Same screenshots | 2026-12-02 | Confirmed: sidebar row ends about 10 px above the tab row |
| The header shows “Selected story”, title-side Notes and Follow up, and “Published completion — 113 changed files” with the agent on its own row | Slices 3, 4 | Same screenshots | 2026-12-02 | Confirmed |
| The return to the Board is available where Dashboard actions renders | Slice 1 | Read `configuredDashboardContent.tsx`: `useBackToBoard` result is in scope beside `<DashboardActions>` | `ca86f063c` | Confirmed; no new context needed |
| Dashboard actions knows the Review changes page | Slice 1 | Read `configuredDashboardContent.tsx` and `DashboardActions.tsx`: `perspective={route.perspective}` is already passed and used by `RecentStories` for `"intent"` | `ca86f063c` | Confirmed |
| The changed-file count is computed from the shown comparison and available to Story Home | Slice 4 | Read `IntentComparisonBar.tsx` (`comparison.shown.comparison.files.length`) and `IntentStoryEvidence.tsx` (receives `StorySummary`) | `ca86f063c` | Confirmed |

Unverified remainder: the new cases' discrimination is observed when each slice
writes them (fail before the change, pass after).

## Current decisions

- The header region keeps its accessible name “Selected story”, so locators
  that find the region stay valid; only the visible label goes.
- The comparison-anchored Follow up beside a Done story's title is dropped, as
  the story directs; the toolbar's whole-story Follow up remains the action.
- Mark as reviewed's new size applies wherever the toolbar shows it, including
  the Board, because it is one control.
- The count on Story Home sits above its tabs, so both tabs show it.
- Slice 6 retires the story-comparison Follow up path that slice 3 leaves
  without a caller, rather than routing the shown comparison into the
  toolbar's Follow up, which the story does not ask for.
- Five Behavior slices: toolbar order, Mark as reviewed layout, header label
  and actions, comparison information, and panel alignment each have their own
  proof loop and can land independently.

## Local verification

Follow the
[shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
selection before authoring the browser tests. Keep the default timeout, and
never use `test.slow()`. Delegated focused proof starts with
`npm run --silent lint -- --authored &&` (AGENTS.md). Frontend focused command
form (from the workspace root):

```sh
npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- <spec files>
```

E2E specs the consumer trace reaches run through
`npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR npm run --silent test:e2e -- <spec files>`.
No broader local suite is required: the change is Dashboard frontend and its
page objects, and hosted CI runs the full frontend and e2e groups.

## Concern evidence

Refinement not needed: five independent slices, each with a mapped proof and
observed premises. This review identified no remaining slice-specific concern.
