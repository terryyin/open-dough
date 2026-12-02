# Line up Back to Board and the Files row on every pointer

**Identity:** SEED-456#align-review-toolbar-and-panel-rows
**Source:** [Line up Back to Board and the Files row on every pointer](../../seeds/SEED-456-streamline-review-changes.md#align-review-toolbar-and-panel-rows),
a bounded retrospective correction of
Give reviewers more room to inspect changes
(SEED-456#streamline-review-changes, `382ccfa49:.planning/seeds/SEED-456-streamline-review-changes.md`),
executed under plan 945
(`382ccfa49:.planning/slice-plans/945-give-reviewers-more-room-to-inspect-changes/PLAN.md`) in
commits `dddeceb4e..a740097d3` on branch
`claude/give-reviewers-more-room-to-inspect-changes`.

## Goal and scope

The reviewed story promised: “The file sidebar's Home row and the Purpose/Proof
tab row end at the same height on the page”; “Move Back to Board to the left
end of the toolbar”; and the toolbar's buttons share “the same height,
icon-above-label layout, and alignment”. This correction makes the first hold
on coarse pointers and makes Back to Board stand like its neighbours, then
separates the test cases that execution bundled.

Exclusions: the Board's toolbar arrangement, the whole-project “Whole project”
wording and heading, and the scope and comparison choices, which
Choose review scope in one dropdown (SEED-456#unify-review-scope-selection, done)
owns (worked elsewhere).

## Current findings

1. **Files row on coarse pointers.** `intent-tabs.css` sets
   `--intent-tab-height: calc(var(--control-size) - 4px)` and derives
   `--intent-tab-row-end` from it, which `.files-actions` takes as its
   `min-height` (`files-sidebar-actions.css`). Its
   `@media (any-pointer: coarse) .intent-tab { min-height: var(--control-size) }`
   bypasses the variable, so on coarse pointers the tab row is 4 px taller than
   the variable says and the Files row (44 px children, padding and border)
   ends 3 px above it. `--intent-tab-row-end`'s `var(--space-3)` repeats
   `.intent-reading-bar`'s `padding: var(--space-3) 0`
   (`intent-file-reading.css`) by value. The alignment proof
   `intent-files-actions-alignment-desktop.spec.ts` runs only on the
   fine-pointer `chromium-desktop` instance.
2. **Back to Board's form.** `BackToBoard.tsx` and `back-to-board.css` render
   their own `tooltip-control` with an inline `review-return-label`, not the
   toolbar's `dashboard-action` form (`DashboardAction.tsx`,
   `dashboard-actions.css`, `banner.css`) that Recent stories and Notes use. On
   pages of 48rem and wider it shows its icon beside its label, 40 px tall,
   beside 50 px buttons with icon above label. Plan 945 slice 2 fixed the same
   mismatch for Mark as reviewed by adopting `DashboardAction`. No test checks
   Back to Board's size or layout.
3. **Bundled and literal test cases from plan 945.**
   `intent-story-comparison-bar.spec.ts` (the first case, lines 57–97) proves
   five promises in one case: status-row placement, the comparison controls'
   row, Story Home's count with the header's absent count and name, the
   header's absent label and title-side actions, and the 375 px fit.
   `recently-done-review-state-mount.spec.ts`'s touch-target case (around
   lines 229 and 232) also asserts the layout promise through
   `expectSitsLikeNotes`. `recently-done-review-toolbar-desktop.spec.ts` asserts
   the literal `rgb(155, 28, 28)` instead of the red Mark as reviewed shares
   with the session block's.

## Preserved promises and constraints

- All of plan 945's delivered promises: the toolbar order (Back to Board,
  Recent stories, the story's actions, Start session) with no Review changes;
  Recent stories' accessible name naming the story; Mark as reviewed's red and
  Reviewed's quiet treatment, size and alignment; the header without label or
  title-side actions; the comparison state on the status row; and Story Home's
  changed-file count.
- Back to Board's narrow-page icon with its name in the tooltip, and its return
  and keyboard behavior (`back-to-board-story-review.spec.ts`,
  `review-changes-project-intent.spec.ts`).
- The fine-pointer alignment that `intent-files-actions-alignment-desktop.spec.ts`
  already proves.

## Architectural direction

- [Architectural North Star › Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  new expectations live in the existing page objects
  (`intent-story-compare-page.ts`, `back-to-board-page.ts`,
  `recently-done-review-state-mount-page.ts`,
  `navigation/dashboard-header-reading.ts`); no new wrapper or fixture.
- [Architectural North Star › Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new cases act directly, without new `act` wrapping.
- PFE: Back to Board reuses the toolbar's existing action form
  (`DashboardAction`/`DashboardActionButton`) instead of styling its own
  button, as Mark as reviewed did in plan 945 slice 2.

## Outside-in proof

| Promise | Owner | Observation |
| --- | --- | --- |
| The Files row ends with the Purpose and Proof tab row on a coarse pointer, at 390 and 1280 px | Slice 1 | A case on the default (touch, coarse-pointer) frontend instance, sharing the row-ending expectation with the desktop case; it fails first by 3 px |
| The same alignment on a fine pointer | Slice 1 (preserved) | Existing `intent-files-actions-alignment-desktop.spec.ts` |
| Back to Board is as tall as Recent stories, shares its top edge, and shows its icon above its label where labels show | Slice 2 | A case on the fine-pointer `chromium-desktop` instance at the review's wide width; it fails first (40 against 50 px) |
| Back to Board's toolbar position, narrow-page tap, keyboard return and read-in-flight cases | Slice 2 (preserved) | Existing `back-to-board-story-review.spec.ts` and `review-changes-project-intent.spec.ts` |
| Plan 945's header, status-row, count, Mark as reviewed and touch-target promises, each in its own case | Slice 3 (preserved) | The split cases in `intent-story-comparison-bar.spec.ts`, `recently-done-review-state-mount.spec.ts` and `recently-done-review-toolbar-desktop.spec.ts` |

## Slices

### 1. The Files row ends with the tab row on coarse pointers

Type: Behavior
Status: done

Behavior: With a file selected and files shown on a touch device (coarse
pointer), at 390 and 1280 px → the Files sidebar's Home / Intent only /
Changes only row and the Purpose and Proof tab row end at the same height
(within 1 px), as they already do on a fine pointer.

Approach: in `intent-tabs.css`, set `--intent-tab-height` to
`var(--control-size)` inside the coarse-pointer media query instead of
overriding `.intent-tab`'s `min-height` there, so `--intent-tab-row-end`
follows the tab's real height. Give the tab row's top inset one name that
both `.intent-reading-bar`'s padding (`intent-file-reading.css`) and
`--intent-tab-row-end` use, so the row end follows the bar's padding by
reference. Leave `.files-actions` taking `--intent-tab-row-end`; its 44 px
coarse children fit within the larger end.

Proof: move `expectRowsEndTogether` from
`intent-files-actions-alignment-desktop.spec.ts` into
`intent-story-compare-page.ts` and add
`intent-files-actions-alignment.spec.ts` (default instance, not in
`desktopSpecs`) with the same two widths. It fails first at 3 px; afterwards
it and the desktop spec pass. Consumer trace terms: `--intent-tab-height`,
`--intent-tab-row-end`, `intent-reading-bar`, `.intent-tab`, plus the Intent
tab and reading specs the trace reaches (Story Home's tabs use the same
`.intent-tab`).

Accepted proof: the new default-instance spec failed first by 3 px at both
widths, then passed with the desktop spec, the Files and reading specs and
the Story Home tab specs (15 files). The tab row's inset is
`--intent-tab-row-inset`. Learning: the frontend group runner refuses a spec
file without its own Vitest import, so instance-specific specs share
expectations and setup helpers, not whole cases.

### 2. Back to Board stands like the toolbar's other buttons

Type: Behavior
Status: done

Behavior: On a story's Review changes page wider than 48rem on a desktop →
Back to Board is as tall as Recent stories, its top edge is level with it, and
its icon sits above its label. On a narrow page it stays an icon whose name
shows in its tooltip, and pressing it returns to the Board with the keyboard
on Review changes as today.

Approach: render `BackToBoard` through the toolbar's action form:
`DashboardActionButton` with the `ArrowLeft` icon, giving `DashboardAction` a
leading placement that renders `tooltip-start` instead of `tooltip-end` (the
leading actions' tooltip alignment, which Review changes and Recent stories
use). Retire `back-to-board.css` and the `review-return` classes once nothing
uses them. If Review changes' hand-written form in `DashboardActions.tsx` can
take the same leading `DashboardActionButton` with its focus ref, adopt it in
the same post-change refactor; otherwise leave it.

Proof: add `expectSitsLikeRecentStories` to `back-to-board-page.ts`, and move
`expectIconAboveLabel` from `stories/recently-done-review-state-mount-page.ts`
to `navigation/dashboard-header-reading.ts` (the toolbar's reading) for both
callers. Add `back-to-board-toolbar-desktop.spec.ts` beside
`back-to-board-story-review.spec.ts`, listed in `desktopSpecs` in
`dashboard/frontend.vitest.config.mts`, opening the review through
`openBacklogReview()` (1000 px wide) and asserting both. It fails first with
Back to Board 40 px against Recent stories' 50 px. Then run the existing
`back-to-board-story-review.spec.ts`,
`review-changes-project-intent.spec.ts`, and the specs the consumer trace
reaches. Consumer trace terms: `BackToBoard`, `review-return`,
`back-to-board.css`, `Back to Board`, `DashboardAction`, `tooltip-start`.

Accepted proof: the new desktop spec failed first (40 against 50 px), then
passed with the Back to Board, Review changes, Done-story toolbar and
sessions-select specs, `review-changes-project-intent.spec.ts` (a frontend
spec) and the e2e side-panel, intent-history and completed-review journeys.
Review changes also took the leading `DashboardActionButton`. The refactor
pass merged the planned `expectSitsLikeRecentStories` with
`expectSitsLikeNotes`'s body into `expectSitsLike(action, like)` in
`navigation/dashboard-header-reading.ts`. Recent stories keeps its own form:
its popover root, story-naming name and separate visible label do not fit
`DashboardAction`.

### 3. Each review-layout case proves one promise

Type: Structure
Status: done

Correction: removes finding 3's test-suite weakness, where one failure
cannot name the broken promise and a literal colour can drift from the
promised agreement. Product behavior is unchanged.

- Split the first case of `intent-story-comparison-bar.spec.ts` into cases for
  the status row above the title, the comparison controls' row above the files,
  Story Home's count with no count or comparison name in the header, the header
  without its visible label and title-side actions, and the 375 px fit. Shared
  opening stays in the spec's existing `openWithLandedRun`.
- In `recently-done-review-state-mount.spec.ts`, keep the touch-target case on
  the 44 px heights and taps and move its `expectSitsLikeNotes` checks into
  their own phone case, which keeps plan 945 slice 2's phone alignment proof.
- In `recently-done-review-toolbar-desktop.spec.ts`, assert that the toolbar's
  Mark as reviewed background equals a session block's Mark as reviewed
  background in the same mount, using the session helpers the
  `recently-done-review-state-mount-page.ts` builders already provide; if
  the desktop mount cannot show a session block within this slice, compare it
  with the page's resolved `--problem` colour instead and record that choice.

Proof: each new case fails when its own promise is broken in a scratch edit
(revert before commit) and the split files pass. Run the three specs on their
instances.

Accepted proof: two scratch product breaks each failed only the cases whose
promise they broke, and the split specs and the state page's other importers
pass. The desktop Done-story mount shows a session block, so Mark as
reviewed's red is compared with the session block's, not `--problem`. The
phone alignment case lives in `recently-done-review-toolbar-phone.spec.ts`
to keep the state-mount spec under 250 lines; both phone cases open through
`selectedOnPhone` in `recently-done-review-phone-page.ts`.

## Execution complete

Product advice: no change. The correction delivered its three promises with
fail-first proof and needs no follow-up correction. Recent stories keeps its
own toolbar form, because its popover and story-naming name do not fit
`DashboardAction`; that is a reasoned difference, not drift.

## Decisive premises

| Premise | Consuming operation | Observation (form and profile) | When | Result |
| --- | --- | --- | --- | --- |
| On the default coarse-pointer instance the Files row and the tab row end apart | Slice 1 | Scratch copy of `intent-files-actions-alignment-desktop.spec.ts` outside `desktopSpecs`, run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- <scratch spec>`; reverted | 2026-12-02, `a740097d3` | Confirmed: fails at 1280 and 390 px, 3 px apart |
| On the fine-pointer instance Back to Board is shorter than Recent stories with its icon not above its label | Slice 2 | Scratch spec in `frontend-tests/review/` temporarily listed in `desktopSpecs`, `openBacklogReview()` then bounding boxes, same command; reverted | 2026-12-02, `a740097d3` | Confirmed: Back to Board 40 px against 50 px, same top (61); icon bottom 90 below label top 72 |
| Back to Board has no consumer of its own classes outside its component and page object | Slice 2 | `grep -rln 'review-return\|BackToBoard'` over `dashboard/src`, `dashboard/frontend-tests`, `dashboard/test-support`, `e2e` | `a740097d3` | Only `BackToBoard.tsx`, `back-to-board.css`, `DashboardActions.tsx`, `configuredDashboardContent.tsx` and `back-to-board-page.ts` (ignoring `e2e/test-results` traces) |
| The review's mount is wide enough for labels | Slice 2 | Read `selected-story-review-mount.ts`: `openBacklogReview` mounts at `wide` (1000 px) | `a740097d3` | Confirmed; the scratch run showed the label |

At `67393c3d9` the files these rows read are unchanged since `a740097d3`,
and the consumer search returns the same files.

Unverified remainder: whether the desktop Done-story mount can show a session
block's Mark as reviewed (slice 3 names its fallback). Discrimination of the
split cases in slice 3 is observed when they are written.

## Current decisions

- The coarse-pointer case runs on the default instance rather than emulating a
  coarse pointer on the desktop instance, since the default instance is the
  phone and tablet profile the finding concerns.
- Back to Board joins the toolbar's action form rather than copying its
  styles, so later toolbar changes reach it.
- The two Story Home count readers stay: `homeCountText` serves Vitest browser
  cases and `expectHomeCounts` serves Playwright e2e journeys, which share no
  page-object layer.
- Two Behavior slices with independent proof loops, then one Structure slice
  that owns the test-boundary correction directly.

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
No broader local suite is required: the change is Dashboard frontend CSS,
one component and its page objects, and hosted CI runs the full frontend and
e2e groups.

## Concern evidence

Refinement not needed: three slices, each with one outcome, a mapped proof, and
observed premises. This review identified no remaining slice-specific concern.
