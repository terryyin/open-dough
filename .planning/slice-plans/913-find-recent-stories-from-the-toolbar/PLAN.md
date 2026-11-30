# Find recent stories from the toolbar

**Identity:** SEED-416#find-recent-stories-from-the-toolbar

**Source:** [Find recent stories from the toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#find-recent-stories-from-the-toolbar)

Design evidence: the seed's
[approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
Only its **Recent stories** button applies here. It is the first control on
the left of the row, with the `crosshair` icon. It is highlighted
(`is-selected`) while a story is selected. The label sits under the icon on
wide screens, and narrow screens show the icon with its name and tooltip.
The mockup's in-page reader, its sample stories, and its title-based tooltip
wording are not part of this plan. The control keeps today's accessible
names.

## Goal and scope

A developer finds the selected story or a recent one from the Dashboard
action row instead of the banner bookmark. The row stays in reach in Intent.
The seed's Scope and Key examples are the promise. This plan does not
restate them.

- One control, moved. `RecentStories` in
  [recentStoriesControl.tsx](../../../dashboard/src/recentStoriesControl.tsx)
  already owns reveal-or-list, the Whole project choice, cross-project
  choices and the Intent scope label. It moves from
  [DashboardBanner.tsx](../../../dashboard/src/DashboardBanner.tsx) into
  [DashboardActions.tsx](../../../dashboard/src/DashboardActions.tsx) as
  the row's first control, keeping its rules. `recentStories.ts`,
  `RecentStoriesChoices.tsx`, the selection and the storage do not change.
- The row's visibility. `hidden={!showsBoard}` in
  [configuredDashboardContent.tsx](../../../dashboard/src/configuredDashboardContent.tsx)
  goes away, so the row shows wherever a project is shown: Board, Intent
  and the agent roster. Those are the places the bookmark was shown.
- Exclusions: the perspective selectors, the perspective URL, Back to
  Board, the list's content and storage, story-reference following, and how
  sibling stories' row actions behave in Intent.
- Assumption: the row on trunk holds the Selected story actions group and
  Start session, as now. Sibling stories that add Review changes or more
  selected-story actions land in any order. Each places its control after
  Recent stories.

## Current decisions

- [ADR 0008 Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts):
  this preparation amended the Recent stories row, with the developer's
  approval on 2026-11-30. It now names the Dashboard actions control and the
  crosshair highlight. The other rows, including Selected story, stay
  unchanged.
- North Star
  [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  add no test-support wrapper. The existing page objects learn the new
  location in one place each:
  [dashboardParts.ts](../../../dashboard/test-support/dashboardParts.ts)
  `recentStories`,
  [dashboard-header-reading.ts](../../../dashboard/frontend-tests/navigation/dashboard-header-reading.ts)
  `recentStories`, and
  [recent-stories-frame.ts](../../../dashboard/frontend-tests/navigation/recent-stories-frame.ts)
  `showsBookmark`/`showsBookmarkFill`. Specs that read through them stay
  unchanged, apart from wording that names the bookmark or banner.
- Intent's layout makes room for the row. The scratch observation below
  shows that the row adds about 33 px of fixed chrome above Intent. That
  breaks Intent's no-document-scrollbar, narrow-fit and heading-reveal
  rules. Fix this in Intent's frame layout, the same way the Board already
  sits under the row. Do not hide the row in Intent or add a special case
  for it.

## Ordered slices

### 1. The Dashboard action row stays in reach in Intent and the roster
Type: Behavior
Status: planned
Proof: mounted cases in `dashboard-actions-start-session.spec.ts` changed to
expect the row in Intent and in the roster, red against today's hiding, then
green; `intent-ci-proof-accessibility`, `intent-story-views-narrow` and
`intent-home-activation-scope` green with the row present;
`development-intent-frame` and `development-intent-frame-sessions` updated
where they assert Board-only chrome is absent from Intent.

Behavior: a project is shown → the developer switches to Intent or the agent
roster → the Dashboard actions row (Selected story actions, Start session)
stays under the banner. Intent's reading still fits without a document
scrollbar at narrow and zoomed widths, and a revealed story heading lands
in the readable area. Returning to the Board keeps the same launcher
element (today's case).

### 2. Recent stories moves from the banner to the row's left
Type: Behavior
Status: planned
Proof: `recent-stories.spec.ts`, `recent-stories-scope.spec.ts`,
`recent-stories-storage.spec.ts`, `intent-recent-stories.spec.ts`,
`intent-bookmark-scope-label.spec.ts`, `intent-home-activation-scope.spec.ts`,
`dashboard-header.spec.ts` and `dashboard-header-compact.spec.ts` pass through
the relocated page objects. Add one mounted case asserting the banner has no
Recent stories control and that the row's first control is Recent stories.
Make it red before the move. The E2E specs that use
`recentStoriesPage.ts` pass: `intent/intent-ci-follow-up-return`,
`intent/intent-done-project-refresh`,
`intent/intent-project-scope-timing-refresh`,
`intent/intent-project-visit-ci` and
`review/story-card-review-arrival-race`.

Behavior: on the Board, in Intent, or in the roster → the developer presses
Recent stories in the row → it reveals an out-of-view selected story or
opens the list, and its choices behave as today (seed examples 1–4). The
popover opens below the row and closes with Escape or a press outside,
returning focus to the control. The banner shows no bookmark (example 6).

The scratch move (Decisive premises) names this slice's three changes. The
control takes the banner's own `selectProject`. The narrow popover is
placed under the row, not at `--banner-height`. `expectBannerRow` drops
Recent stories from the banner's controls.

### 3. Recent stories takes the row's crosshair form
Type: Behavior
Status: planned
Proof: `recent-stories-frame.ts` replaces the bookmark-fill check with
the row's highlight check. Mounted cases cover the wide form, with the
"Recent stories" label under the crosshair, and the phone width, with the
icon only, its accessible name and tooltip, and a tap opening the list
(example 5). They also cover the highlight with and without a selection
(examples 1–2). Each is red before the change.

Behavior: a story is selected or none is → the row shows the crosshair,
highlighted only while a story is selected. Wide pages show the label under
it, as Start session does. Narrow pages show the icon with its name and
tooltip. Today's accessible names and the Intent scope text stay.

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
  npm run test:dashboard:frontend -- frontend-tests/intent frontend-tests/navigation \
  frontend-tests/launches/dashboard-actions-start-session.spec.ts
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- --workers=1 \
  intent/intent-ci-follow-up-return.spec.ts intent/intent-done-project-refresh.spec.ts \
  intent/intent-project-scope-timing-refresh.spec.ts intent/intent-project-visit-ci.spec.ts \
  review/story-card-review-arrival-race.spec.ts
```

Slice 1 changes the page frame for every perspective. So after slice 1, and
again before landing, run the whole dashboard-frontend group locally. Also
run `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e` after slice
2. Run the post-change refactor on each slice before publication. Hosted CI
runs the full groups.

| Seed example | Owning slice | Observation |
| --- | --- | --- |
| 1 reveal, then list | 2 (behavior), 3 (highlight) | `recent-stories.spec.ts` reveal and list cases through the row |
| 2 no selection | 2, 3 | Empty-history case; unhighlighted crosshair case |
| 3 other project | 2 | Existing cross-project choice case and `intent-project-visit-ci` E2E |
| 4 Intent scope and Whole project | 1 (row present), 2 | `intent-recent-stories.spec.ts`, `intent-bookmark-scope-label.spec.ts` |
| 5 phone width | 3 | New narrow mounted case |
| 6 no banner bookmark | 2 | New banner-absence case |

## Decisive premises

Observations used checkout HEAD `3638dac38` on macOS with Node 24.21.0 and
Vitest browser Chromium, on 30 November 2026, at load averages 13–26. The
scratch edit was reverted before any record write.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Showing the row in Intent and the roster affects only "row hidden" assertions and Intent layout (slice 1) | Scratch edit `hidden={false}` in `configuredDashboardContent.tsx`, then `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/intent frontend-tests/navigation frontend-tests/launches/dashboard-actions-start-session.spec.ts` | 481 passed and 10 failed. Five failures assert the row or Board-only chrome is absent in Intent or the roster: `dashboard-actions-start-session` ×2, `development-intent-frame` ×3, `development-intent-frame-sessions`. Three failures are layout: `intent-ci-proof-accessibility` (document scrollHeight 289 vs 256), `intent-story-views-narrow` (28 px overflow), and `intent-home-activation-scope` (revealed heading at 137.5, needs < 121). `story-reference-identity` failed once under load. It passed when rerun with the same scratch edit, and its failure is not from this change. |
| The three layout specs pass today (slice 1 red/green) | The scratch edit was reverted, then the same runner ran those three specs plus `story-reference-identity` | 4 files and 10 tests passed |
| Recent stories behavior survives the move, and the tests follow it through page-object edits (slice 2) | Scratch edit: removed `<RecentStories>` from `DashboardBanner.tsx`. Rendered it first inside `DashboardActions` from `configuredDashboardContent.tsx` with `hidden={false}`, and passed `onSelectProject={showStories}` as a proxy for the banner's `selectProject`. Rescoped `dashboard-header-reading.ts` `recentStories` from `banner` to `page`. Ran `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- frontend-tests/navigation/recent-stories frontend-tests/intent/intent-recent-stories frontend-tests/intent/intent-bookmark-scope-label frontend-tests/navigation/dashboard-header`, then reverted | 13 passed and 6 failed. In four, `expectBannerRow` still lists Recent stories among the banner's controls: `recent-stories`, `dashboard-header`, `dashboard-header-compact` and `intent-bookmark-scope-label`. That page-object list drops the entry. The cross-project Intent choice did not keep Intent on the other project. That comes from the `showStories` proxy: the move must pass the banner's own `selectProject` (`ConfiguredDashboard.tsx`) to the control. In the short touch chooser the last choice was out of reach. `recent-stories.css` places the narrow popover at `--banner-height` and caps its height by it, so it must be placed under the row. Reveal, list, Whole project, storage and the other Intent cases passed through the row. |
| The row's existing control renders the wide label and narrow icon forms (slice 3) | The wide and narrow Start session cases in `dashboard-actions-start-session.spec.ts` passed in the scratch run above | Passed. `DashboardActionButton` provides both forms. |

## Preparation review

Slice-plan refinement was not needed. The three slices have separate
proof loops. Slice 1 makes the row visible in more places and fixes the
layout. Slice 2 moves the control and its locators. Slice 3 changes the
control's look. No slice-specific concern remains. Slice 2 is the largest. The
scratch move settled its three changes, and the other work is page-object
relocation. If it overruns, split the E2E page-object move into its own
slice.
