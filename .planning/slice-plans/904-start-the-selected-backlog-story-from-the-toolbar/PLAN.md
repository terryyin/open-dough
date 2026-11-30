# Start the selected Backlog story from the toolbar

**Identity:** SEED-416#start-the-selected-backlog-story-from-the-toolbar

**Source:** [Start the selected Backlog story from the toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#start-the-selected-backlog-story-from-the-toolbar)

Design evidence: the seed's
[approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
Its Selected story actions group (`role="group"`, name "Selected story
actions") applies here, with Start execution (`play`), Start refinement
(`pencil`), Inspect story (`list`, named Hide detail while open), and Notes
(`notebook-pen`, "Notes (n)" with a count). Each has its label under the icon
on wide pages and only the icon, with its accessible name and tooltip, on
narrow pages. A disabled Start is described by the card's reason sentence.
The mockup's Open terminal, Follow up, Mark as reviewed, Recent stories and
in-page reader belong to sibling stories.

## Goal and scope

From the Dashboard action row, a developer prepares, starts, inspects, or
annotates the story they selected. The seed's Scope and Key examples are the
promise, and this plan does not restate them. Two developer decisions
(30 November 2026) shape it. Today's Start gates stay, so not being assessed
ready leaves Start execution offered with its note. Inspect story and Notes
move for every stage.

- Exclusions: the Taken card's kept-execution Start, Open terminal, Follow up,
  Recently done story review state, and Review changes belong to sibling
  stories. Launch dialogs, gates, eligibility derivation and story detail
  content are unchanged.
- Assumption: the Dashboard action row is on trunk (it is, at `3df75def8`).
  [Review the current scope](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar)
  ([plan 899](../899-review-the-current-scope-from-the-toolbar/PLAN.md))
  adds Review changes at the row's left, and either story may land first. The
  Selected story actions group sits after Review changes when present and
  before Start session, so whichever lands second rebases onto the other's
  row without a product decision.

## Current decisions

- [ADR 0008 Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts):
  the toolbar reads the Selected story and never sets it. Inspect still opens
  or closes the Story card's inline detail and leaves the selection as it is.
  The Story card still holds its facts, Session entries, and the Taken and
  Recently done story actions the sibling stories have not moved. No ADR
  clause changes.
- One gate rule. The Start availability now computed inside
  [StoryCardLaunches.tsx](../../../dashboard/src/StoryCardLaunches.tsx)
  (open session, unread evidence, startup, dependencies for a fresh
  execution, kept one-shot and kept preparation resumption, workflow notes)
  moves with the Backlog Starts into one toolbar component that renders
  `StartLaunch`. It keeps the same `launches` contract, so the mounted
  [story-card-launch-page.ts](../../../dashboard/frontend-tests/launches/story-card-launch-page.ts)
  mounts that component instead. The card keeps its startup status,
  dependency reason sentence, creation entries and Session entries. It keeps
  launch answers through its existing `unshown` path, which then covers every
  workflow because no Start remains on the card. The toolbar Start is
  described by the card's reason element by id, as today's Start is.
- Startup protection: while the selected story starts, its toolbar actions
  are disabled and described by the card's startup status id. The keyboard
  handoff at startup keeps going to the story's card (`storyCard(identity)`
  in `StartLaunch`), unchanged.
- Inspect from the toolbar calls `useStoryInspection(project).toggle` and,
  when opening, brings the card into view with `bringStoryIntoView`, the
  part of `revealStory` that leaves focus alone, so the detail it opens is
  in view and focus stays on the toolbar control.
- Notes from the toolbar renders the existing `StoryNotes` control
  ([StoryNotesControl.tsx](../../../dashboard/src/StoryNotesControl.tsx))
  for the selected story. A Recently done story's title is its done record's
  title, or its identity when there is none, as
  [DoneStoryCard.tsx](../../../dashboard/src/DoneStoryCard.tsx) shows it.
- The stage of the selected identity comes from the published work the row
  already has beside it (`work` in
  [configuredDashboardContent.tsx](../../../dashboard/src/configuredDashboardContent.tsx)).
  A Backlog entry offers Starts. Backlog and Taken entries offer Inspect
  story. Any entry, including a Recently done one, offers Notes. A selection
  that no published entry names offers nothing.
- North Star
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  add no test-support wrapper. Specs reach these actions only through page
  objects. Slice 1 makes the page objects the only place that knows where a
  story's Start, Inspect story and Notes live, so slices 3, 4, 6, 7 and 8 change that
  knowledge in one place per suite.
- North Stars
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  new mounted cases are plain Vitest Browser Mode on `mountBoardFrame`.
- PFE: reuse `StartLaunch`, `LaunchDialog`, `StoryNotes`, the page's
  selection and inspection owners, `revealStory`, and the row's icon form
  from `StartSession`'s `dashboard-action` styling. Add no new dialog,
  state owner, or width rule.
- File size (250-line check): the expected edits are
  `StoryCardLaunches.tsx` (244), `StoryCard.tsx` (243),
  `launchStoryCardPage.ts` (243) and `dashboardPage.ts` (240). Each shrinks
  or stays close to its size because the Starts and inspection group leave
  the card. A file that would pass 250 is split by responsibility in the
  slice that grows it. The new toolbar component holds the moved Start
  rule, so it is not appended to `DashboardActions.tsx`.

## Decisive premises

Observed in this preparation workspace at `3df75def8`, macOS, Node 24.21.0,
30 November 2026, after `npm ci`. Load average 10.07. The scratch edits were
reverted, and afterwards `git status` showed only this story's seed.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| The action row can read the page's Selected story and open a card's detail | Scratch: `DashboardActions` called `useStorySelection(source.id)` and `useStoryInspection(source.id).toggle`, rendering a button for the selected identity. A scratch spec on `mountBoardFrame(boardWork([story("Alpha", 7)]))` asserted that the button was absent, clicked the card's empty area, pressed the button, and expected the card's Hide detail. `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/frontend.vitest.config.mts <scratch spec>` | Passed (2.5 s). The row is inside both page owners, and inspection opened from outside the card |
| Not being assessed ready leaves Start execution offered | `launchWorkflows.execution.note` in [launchWorkflow.ts](../../../dashboard/src/launchWorkflow.ts) and `startUnavailable` in `StoryCardLaunches.tsx` gate execution only on dependencies, open session, unread evidence and startup. This is the behavior the toolbar keeps, moved unchanged rather than re-derived | Existing proof: the `Not assessed as ready` cases in the launch specs keep passing through slice 1's page objects. Slice 2 adds the toolbar case |
| Consumers of the card's Starts, Inspect story and Notes | `grep -rlE 'name: "Start (execution\|refinement)"' e2e dashboard/frontend-tests dashboard/test-support` gives 50 files. The inspection and notes page-object functions (`inspectedDetail`, `hideDetail`, `tapInspectStory`, `inspectionToggle`, `storyNotesControl`, `storyNotesNames.control`, `inspectionGroup`) appear in 39 files. Nine mounted specs mount `StoryCardLaunches` through `story-card-launch-page.ts` or `story-startup-page.ts` | Located, not settled. Slice 1 settles it. A scratch change to each page-object function's location must fail every spec that reaches it, and afterwards the grep finds no direct lookup outside page objects |

## Ordered slices

### 1. Page objects alone know where a story's Starts, Inspect story and Notes live

Type: Structure
Status: done
Estimate: 15 active minutes. Command time does not count.

Internal change: every e2e and mounted spec reaches a story's Start
execution, Start refinement, Inspect story or Hide detail, and Notes through
a page-object function given the story's card, such as `storyStart(card,
workflow)`. Today these functions return the card's own control. Spec-level
`getByRole("button", { name: "Start execution" })` lookups on a card move
into those functions. Assertions on card-only presentation (the card's
launch group, tooltip placement on the card, tab order through card
actions) are listed as the readers slices 3, 4, 6 and 7 change. They are not
rewritten here.

Unchanged behavior: every affected spec passes as before.

Enables: slices 3, 4, 6, 7 and 8, which change only these functions plus the listed
card-presentation readers.

Proof: the grep in the consumer premise finds no direct lookup outside
`dashboard/test-support/` and the mounted page modules. A scratch change of
each function's locator to a missing control fails the specs the grep
listed, which records the consumer set in this plan. The full selections
below pass. `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e`
pass.

Consumer set (settled in slice 1). Location functions: Playwright
`storyStart`, `storyInspect`, `storyHideDetail` beside `inspectionToggle`,
`storyNotesControl` in `dashboard/test-support/storyCardControls.ts`;
mounted `storyStart`, `storyInspect`, `storyHideDetail`, `storyNotes` in
`dashboard/frontend-tests/page-objects/storyActions.ts`. Spec files that
call each directly (e2e / mounted / support modules): `storyStart` 31 / 7 /
9, `storyInspect` 24 / 20 / 7, `storyHideDetail` 7 / 12 / 7, `storyNotes`
0 / 3 / 0, `inspectedDetail` 20 / 0 / 13, `hideDetail` 7 / 0 / 6. About 73
more e2e specs reach the Starts only through support modules
(`launchStoryCardPage.ts` `backlogLaunchers`, `startProgressPage.ts`,
`cursorSessionRecovery.ts`, `responsiveStart.ts`, `keptStartJourney.ts`),
so the e2e gate adds the importers of those modules.

Card-presentation readers for slices 3 and 6 (read the card's own layout,
not a story action): mounted `launches/story-card-launch-page.ts` and
`story-startup-page.ts` (mount `StoryCardLaunches`; their nine specs, with
`story-card-launch-dialogs` and `story-card-launch-offers` asserting Start
names and tooltips); `navigation/frame-launch-look` (page-level Start
refinement); `review/story-review-action-mount` (Launch actions and
Inspection actions group placement and order); `navigation/accessible-board-keyboard`,
`accessible-board-scroll`, `board-clamp`, `board-reading-keys` (tab and key
stops through card actions); e2e `launchGroup`/`expectStartNote`/
`expectNoteTooltip`/`enabledStoryCardLaunchActions` in `storyCardControls.ts`
and their nine launch specs (start note and tooltip on the card,
`agent-launch-story-card-open-session` tab order); `agent-launch-ad-hoc`
(Backlog column Start count); `stories/story-card-inspection` (several
cards' details open at once); `snapshotButtons.ts` (page-wide detail
toggle count). Slice 3 owns the Start rows and slice 6 the inspection
rows. Each is a one-place edit except the tab-order and group-placement
readers, which slice 3 or 6 rewrites against the row. The refactor pass
put the action names in `dashboard/test-support/storyActionNames.ts` and
added a mounted `inspectionToggle` to `storyActions.ts`.

Slice 1 proof (30 November 2026, evidence in the worktree's
`open-dough/evidence`): mounted gate 31 files, 83 tests pass; both
typechecks and lint pass; e2e gate 148 specs pass except
`agent-launch-codex.spec.ts:127` (5 s wait for the session entry after the
dialog's Start, load 15), which then passed 6/6 alone at load 7–13. At
load 28 the refactor's focused e2e run also missed fixed waits in
`agent-launch-story-card-open-session`, `side-panel-content-switching` and
`story-readiness-accessible`, all green on rerun. None fails at a changed
line; these load-sensitive bounds are test defects owed a separate repair,
and hosted CI judges this revision.

### 2. The selected Backlog story's Starts are in the action row

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: a Board with a ready Backlog story, a story blocked by two
dependencies, a refined but not-ready story, and a story whose startup is
running.
Trigger: select one of these stories, or change or clear the selection,
then use the row's Starts.
Result (seed examples 1–4 and 6 for Starts): the Selected story actions
group offers Start execution and Start refinement for the selected Backlog
story. Each opens today's dialog for that story. A blocked Start execution
is visible, disabled, and described by the card's "Execution unavailable: 2
blocking dependencies…" sentence. A not-ready story's Start execution is
offered and described by "Not assessed as ready". During startup both are
disabled and described by the startup status. A Taken selection offers no
Starts here. Changing the selection retargets the group, and clearing it
removes the group. At 390 px each Start is an icon with its accessible name.
The cards' own Starts remain in this interim. Slice 4 removes them.

Move the gate rule into the toolbar component, keep the card's interim
Starts on the same rule, and mount the component in the row.

Proof: new mounted spec
`dashboard/frontend-tests/launches/selected-story-starts.spec.ts` on
`mountBoardFrame`, one case per result above. Each fails first with the
group absent. The nine `StoryCardLaunches` mounted specs pass through the
moved page.

Slice 2 result (30 November 2026): the gate rule is `storyStartGate.ts`,
read by the card and by `StoryStarts.tsx` (the Starts group, mounted in the
row by `SelectedStoryStarts.tsx`). Card ids come from `storyCardIds.ts`
(`.detail`, `.startupStatus`), which slice 5's Inspect can reference. A
Start resting on its card asks the card to focus the new session through
`storyLaunchedHere.ts`. The row is one grid row, the group before Start
session, and a noted row Start shows its note tooltip on wide pages.
`DashboardActionButton` in `Icon.tsx` builds row buttons. Proof: the new
spec's 7 cases failed first with the slot removed and pass; 40 mounted
files (118 tests), `agent-launch-story-card` e2e and the typecheck pass.
`mountBoardFrame` has no truly ready story, so the offered case uses an
unassessed story; the ready note is proven in `story-card-launch-offers`.
Slice 3 moves the card-launch focus journey (`agent-launch-story-card`
lines 107 and 161) onto the row Start. Follow-up from the refactor pass:
`StartSession`'s `followUp` and `inDashboardActions` props encode one
choice.

### 3. Start journeys and their readers use the row's Starts

Type: Structure
Status: done
Estimate: 15 active minutes. Command time does not count.

Split from the original slice 3 at execution (30 November 2026), because
slice 1 found about ten card-presentation readers besides the location
functions.

Internal change: slice 1's Start functions (Playwright and mounted
`storyStart`) select the story and return the row's Start, and the listed
Start card-presentation readers (start note and tooltip, disabled
description, tab order, `launchGroup` and `enabledStoryCardLaunchActions`
readers, the mounted `story-card-launch-page.ts` and `story-startup-page.ts`
pages and `frame-launch-look`) read the row. The card-launch focus journey
in `agent-launch-story-card` presses the row's Start. The cards' Starts
still render.

Unchanged behavior: every launch journey keeps the same dialog, startup
handoff to the card, answers, kept-start resumption and recovery outcomes
through the row.

Proof: the Start consumer selection below passes with the functions
pointing at the row, and a scratch break of the row Start fails it.

Slice 3 result (30 November 2026): the Playwright `storyStart` is async;
for a Backlog card it selects the story by its heading when not already
selected and returns the row's Start, and a Taken card's kept Start stays
the card's. About 100 call sites await it, and `installedStoryCardPage`,
`storyColumnsPage`, `startProgressPage` and
`agent-launch-execution-checkout-warning` now go through it.
`expectStartsBlocked` checks stories one at a time. Proof: the e2e
selection (195 specs, `s3-e2e-files.txt`) passed after two specs re-find
their Start after another selection or a reload; the
`agent-launch-story-card` focus journeys pass through the row, so the
startup handoff still focuses the card's new session; a scratch break of
`SelectedStoryStarts.tsx` failed 9 tests in 6 specs; both typechecks
pass. The mounted side moved to slice 4, because its readers read the
card's own Starts, tab and touch stops: the mounted `storyStart`,
`story-startup-page.ts`, `responsive-story-startup`,
`accessible-board-keyboard`, `accessible-board-touch`, `board-swipe`,
`board-paging-side-panel`, `board-paging-launch-dialog`,
`story-card-selection` and `frame-launch-look`, plus e2e
`storyReadinessScan.ts` reading order and the `launchGroup` and
`storyCardLaunchActions` readers behind `snapshotButtons`. Learning for
slice 6: a select-then-press function makes selection a side effect, so
callers await it, avoid parallel checks across stories, and re-find an
action after another selection or a reload.

### 4. Backlog cards hand their Starts to the toolbar

Type: Behavior
Status: done
Estimate: 15 active minutes. Command time does not count.

Pre-condition: a Board with Backlog stories, one blocked and one starting.
Trigger: look at a Backlog card.
Result: no Backlog card renders Start execution or Start refinement or its
launch group. The dependency reason, startup status, launch answers and
Session entries stay on the card, and the row's Starts are described by
them. Readers that count Starts in the Backlog column count none.

Remove the card's Starts and the interim card-only paths they needed.
Point the mounted `storyStart` at the row and rewrite the mounted and e2e
readers slice 3 left (listed in its result).

Proof: a mounted assertion that a Backlog card renders no Start fails
first while the card still renders them. The Start consumer selection below
passes.

Learning for slices 5–6: the mounted `storyStart` selects by dispatching a
click at the heading's centre, because a programmatic `click()` at (0, 0)
falls inside a hidden control's empty rectangle and the card ignores it.
`board-mount.ts` mounts the row (`SelectedStoryStarts` in a "Dashboard
actions" nav), so the row's Inspect and Notes join it there.

Slice 4 result (30 November 2026): Backlog cards render no Start or
launch group; the Taken card's kept Start is `KeptStoryStart`, the row's
is `StoryStarts`. A failed row launch's answer shows once, on the card,
and describes the row Start through `storyCardIds(identity).launchAnswer`.
On no-hover pages row Starts are icons with the note under the noted
Start, and the row keeps a gap before Start session. Proof: new
`selected-story-starts` cases (no card Start, answer once, phone no-hover
form) failed first; 35 mounted files (105 tests), the 196-spec e2e
selection and both typechecks pass; screenshots `s4r-visual-*` in the
evidence directory. Open design choice for the developer: on a touch phone
the note under Start execution spaces the refinement icon about 110 px
away; packing the icons as the mockup does needs the note out of the row's
layout. Recommendation: keep it. Follow-up: `StartLaunch`'s
`inDashboardActions` and `answerId`, like `StartSession`'s paired props,
encode one choice.

CI repair of slice 4 (run 46339470023): `board-paging` and
`board-scroll-side-panel` measured the Board from the banner, but the
mount now holds the action row, as the real app always has; they now
check banner → row → Board. Distribution Tests (2/3) hit the run deadline
on a uniformly slower runner (median test 1.47× the green branch run, no
outlier); main's shard 2 recently used 277–285 s of about 305 s, so that
shard's headroom is owed a separate decision (rebalance or budget).

### 5. Inspect story and Notes are in the action row for any selected story

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: a selected Backlog story, a selected Taken story with two
notes, and a selected Recently done story.
Trigger: press the row's Inspect story or Notes, and change or clear the
selection.
Result (seed examples 1, 4 and 5 for these actions): Inspect story opens
that card's detail in view and is named Hide detail while open. Pressing it
again closes the detail. Notes opens that story's notes dialog and is named
"Notes (2)" for the Taken story. The Recently done story offers Notes and
no Inspect story. The group retargets or disappears with the selection. At
390 px both are icons with their accessible names. Card controls remain in
this interim. Slice 8 removes them.

Proof: new mounted spec
`dashboard/frontend-tests/stories/selected-story-inspection.spec.ts` on
`mountBoardFrame`, one case per result. Each fails first with the controls
absent from the row.

Learning for slice 6: the row's group is `SelectedStoryActions.tsx` (Inspect
in `SelectedStoryInspect.tsx`, Notes as `StoryNotes` with
`inDashboardActions`); `mountBoardFrame` takes `storyNotes`. While card
controls remain, a story's notes waiting or unreadable status shows twice
(card and row); removing the card's control leaves the row's.

Slice 5 result (30 November 2026): `SelectedStoryActions.tsx` derives the
selected entry's stage from `work` and renders one Selected story actions
group: Starts (Backlog), Inspect story (Backlog, Taken;
`SelectedStoryInspect.tsx`, aria-controls the card's detail id) and Notes
(any published entry; `StoryNotes` row form). While the story starts all
of them are disabled and described by `storyStartupReason`. The row's
Notes shows waiting or unreadable notes as its note and description, not
as a status paragraph. Proof: `selected-story-inspection` (7 cases, each
failed first), 70 mounted files (264 tests), 16 e2e specs and both
typechecks pass; screenshots `s5r-visual-after2-*`. For slice 6 or 7: the e2e
`storyNotesPage.expectWaiting` reads the card's status and moves to the
row Notes' description. Follow-ups: make done-record details page-held so
the row does not read a done record a second time for its title; give the
row/card form choice in `StartSession`, `StartLaunch` and `StoryNotes` one
representation.

CI repair of slice 5 (run 46342542756): the row read a selected Done
story's record again for its title, adding a request beside the Recently
done column's and the hidden row's read beside Intent's. Done stories read
on the page are now kept per project in `doneStoriesRead.ts` (added by
`doneDetails.ts`), and the row takes the title from there, reading
nothing; until something has read the record, Notes names the identity.
This also settles the done-title follow-up above.

### 6. Inspection and notes journeys and their readers use the row

Type: Structure
Status: done
Estimate: 15 active minutes. Command time does not count.

Split from the original slice 6 at execution (30 November 2026), as slice
3 was, because the inspection and notes functions reach about 40 specs.

Internal change: slice 1's Inspect and Notes functions (Playwright
`storyInspect`, `storyHideDetail`, `inspectionToggle`, `inspectedDetail`,
`hideDetail`, `storyNotesControl` and the notes page objects; mounted
`storyInspect`, `storyHideDetail`, `inspectionToggle`, `storyNotes`)
select the story and return the row's control, as slice 3 did for Starts,
except where a reveal from story navigation opens a target's detail
without changing the selection. The e2e `storyNotesPage.expectWaiting`
reads the row Notes' description. Readers of the card's inspection group
(`story-review-action-mount` placement, keyboard and touch stops,
`story-card-inspection` several open details, `snapshotButtons`,
`storyReadinessScan` reading order) are listed and rewritten in slice 7
unless they already read through these functions. The cards' controls
still render.

Unchanged behavior: every inspection and notes journey keeps its detail,
notes and Canonical record outcomes through the row.

Proof: the inspection and notes consumer selection below passes with the
functions pointing at the row, and a scratch break of the row's Inspect
story and Notes fails it.

CI repair of slice 6 (run 46349844888): `read-failure` counted page-wide
detail toggles, and inspecting now selects the story, so the row's
Selected story actions joined the count. `expectSnapshotButtons` counts
card controls within the Board and the row's group separately.

CI repair of slice 7 (run 46353500763): `production-watcher-updates`'s
beforeAll ran all preparation under the hook's 30 s limit and outgrew it
on a contended shard start. Preparation now runs in named steps inside the
first test under a stated budget, with the native daemon started beside
publication. Its isolated Codex home also turns the plugins feature off,
which ended a leaked plugins.git fetch that failed local runs.

Slice 6 result (30 November 2026): Playwright and mounted `storyInspect`,
`storyHideDetail`, `inspectionToggle`, `storyNotesControl`/`storyNotes`
are async, select the story and return the row's control; `inspectedDetail`,
`focusCanonicalRecord`, `tapInspectStory` and the notes page follow, and
`storyNotesPage.expectWaiting` reads the row Notes' description. Readers
of the card's own controls use an interim `cardControls(card)` (both
suites), which slice 7 removes. Open design question (focus): the card's
Hide detail returns the keyboard to the card; the row's keeps it on the
row. So `hideDetail` stays on the card, as do `storyReadinessAccessible`,
`story-dependencies-touch` and the `hideDetail` callers asserting card
focus (`story-dependencies`, `backlog-preparing`, `queuedPlanNavigation`,
`storyReadinessGaps`, `story-readiness*`). Through the row, a scrolled
inspection's focused Canonical record left the viewport as facts arrived
(`published-facts-reading:88`, `branch-progress-reading:38`); both stay on
the card pending that answer. Card readers left for slice 7: the above;
selection-neutral inspection (`story-card-inspection`, `storyCardSelection`
`expectInspected`, the `storyCardPages` inspect and hideDetail cues for
`side-panel-content-switching`, `auto-refresh-recovery` with
`snapshotButtons`, `responsive-session-refinement-restart:61`,
`intent-selection-reads`); `storyReadinessScan`; mounted keyboard, touch,
scroll, swipe and clamp stops (`accessible-board-keyboard`, `-touch`,
`-scroll`, `-announcements`, `board-clamp`, `board-swipe`, `board-height`
with a 1 px scroll end through the row), `story-card-selection`,
`story-reference-navigation`/`-done-page`, `story-url-arrival` (the row's
Inspect reveals), `story-review-action-mount`, and the `mountStoryStartup`
specs (`follow-up-note-handoff`, `responsive-story-startup`,
`startup-recovery-reads`), whose row renders only Starts. Proof: mounted 35
files (94 tests), e2e 131 specs, both typechecks pass; a scratch break of
the row's Inspect story and Notes failed 12 mounted tests in 4 files and
6 of 6 e2e specs.

### 7. The card's remaining inspection and notes readers use the row

Type: Structure
Status: done
Estimate: 15 active minutes. Command time does not count.

Split from the original slice 7 at execution (30 November 2026), because
slice 6 left about 25 card readers besides the removal.

Internal change: every reader slice 6 left on `cardControls(card)` reads
the row instead. Journeys that expected Hide detail to return focus to the
card follow the Current decision: focus stays on the row's control.
Selection-neutral inspection journeys select the story first, unless the
journey's promise is that the selection stays; such a journey, and a
journey that needs several details open at once, is returned for a
decision rather than rewritten. The mounted keyboard, touch, scroll, swipe
and clamp stops read the row's controls in their place in the reading
order. The `mountStoryStartup` row offers Inspect story and Notes where the
specs need them. Before moving `published-facts-reading:88` and
`branch-progress-reading:38`, reproduce through the row the focused
Canonical record leaving the viewport as facts arrive; a reproduced scroll
is a product defect this slice fixes. The cards' controls still render.

Unchanged behavior: the same detail, notes, Canonical record, focus as
decided, and reading-order outcomes, through the row.

Proof: the inspection and notes consumer selection passes with no
`cardControls` caller left except the slice 8 card assertions.

Slice 7 result (30 November 2026), a partial green boundary: Playwright
`hideDetail` goes through the row, and focus stays on the row's Inspect
story. Its card-focus callers (`backlog-preparing`, `story-dependencies`,
`story-readiness`, `storyReadinessGaps`, `queuedPlanNavigation`,
`storyReadinessAccessible`) assert that now. Also moved to the row:
`storyReadinessAccessible`'s keyboard open and close, `story-dependencies-touch`,
`published-facts-reading` and
`branch-progress-reading`; mounted `accessible-board-touch`, plus
`board-clamp`, which now reads the last card itself. Repro: through the row,
the focused Canonical record left the viewport 30 of 30 times
(`--repeat-each 10`, load about 3 to 7). The row Inspect's reveal keeper kept
the card's start in view as facts resized it, and focus inside the card did
not end it. Fix: `SelectedStoryInspect` ends that keeping once the keyboard
enters the opened detail. After the fix it passed 30 of 30 at load about 6.5.
Returned for a decision, because these journeys promise the selection stays:
`story-card-inspection` (several open details do hold per identity through
the row), `auto-refresh-recovery` (`snapshotButtons` counts the page's
Inspect buttons, and selecting adds the row's), and `side-panel-content-switching` through the `storyCardPages`
inspect and hideDetail cues and `expectInspected`. `intent-selection-reads`
selecting the queued story broke its kept feature selection.
`responsive-session-refinement-restart:61` needs the card readable while
another story's Hide detail keeps focus. `board-swipe` swipes from the
card's own Inspect while asserting no selection. `story-url-arrival` counts
reveals. Left for slice 8 (card order or layout): `accessible-board-keyboard`,
`-scroll` (the card's own top under the sticky heading),
`-announcements`, `board-height` (1 px Board extent after Hide detail
through the row, even when selected first), `story-card-selection`,
`story-reference-navigation`/`-done-page`, `story-review-action-mount`,
`storyReadinessScan`, and the `mountStoryStartup` specs. Their mount has
local selection and inspection, so reusing `SelectedStoryActions` there
needs the page selection and inspection providers.

### 8. Story cards hand Inspect story and Notes to the toolbar

Type: Behavior
Status: done
Estimate: 15 active minutes. Command time does not count.

Pre-condition: Backlog, Taken and Recently done cards, one with waiting
notes.
Trigger: look at the cards, and run the inspection and notes journeys.
Result: no Story card renders Inspect story, Hide detail, Notes or its
inspection group, except a session entry's own controls. Every journey
selects the story and uses the row, with the same detail, notes and
Canonical record outcomes. The reveal from story navigation still opens a
target's detail without changing the selection. The notes waiting state
shows once, in the row.

Remove the cards' inspection group and the interim `cardControls`.
Rewrite the readers slice 7 returned or left (its result lists them).
Coordinator decision (30 November 2026, within the approved scope): with
no Inspect story on a card, inspecting means selecting the story and using
the row, so a journey's step that promised inspecting leaves the
selection unchanged is retired behavior. Each such journey selects first
and keeps its own promise (side panel content, kept feature selection,
button counts including the row's, swipe and reveal counts); a promise
that cannot then hold is returned. `board-height`'s 1 px shorter Board
after Hide detail through the row is diagnosed, not tolerated.

Proof: a mounted assertion that cards in each stage render neither control
fails first while they still do. The inspection and notes consumer
selection below passes.

Slice 8 result (30 November 2026): no Story card renders Inspect story,
Notes or the "Inspection actions" group. A Taken card's Review changes sits
in a quieter `story-card-quiet-actions` group, and the Done card's "Story
actions" group keeps everything except Notes. `onInspect`, `.inspect-story`
CSS and both `cardControls` are removed. The new mounted card assertion
failed first. `mountStoryStartup` mounts the page's selection and inspection
owners, with the story selected, and the real `SelectedStoryActions`. Cause
of the board-height defect: the row's label line (18.2 px) and a Start's shown
note line (19.6 px) made the row 81.78 px tall, so the Board's scroll end fell
a pixel short. Row lines are now whole-pixel (`1.125rem` and `1.25rem` in
`dashboard-actions.css`). Steps retired under the coordinator decision:
card-stop keyboard walks, the chevron checks, the Board inspect in
`intent-selection-reads`, and the "not selected after inspect" step in
`side-panel-content-switching`. `story-url-arrival` counts reveals up to the
row's Inspect story, then asserts the detail is in view. Proof: mounted gate
37 files (106 tests) passed. The e2e gate (209 specs) left 2 failures, and
both pass after their fixes. Both typechecks pass.

Slice 8 overran its 15 minutes (15.2 active minutes; the card readers that
slice 7's lists missed, in `responsiveStart` and `recently-done-follow-up`,
and the row's fractional height behind `board-height` took the time). The
refactor pass restored the e2e startup-protection observation on the row
and added a mounted case for the cards' quieter actions (empty group
hidden, Review changes quiet). Full gates: 37 mounted files (106 tests),
209 e2e specs and both typechecks pass.

### 9. One Selected story actions implementation with trunk's Taken toolbar

Type: Structure
Status: done
Estimate: 15 active minutes. Command time does not count; a reconciliation
of this size may overrun, and the overrun is recorded rather than split.

Decision (developer, 30 November 2026): reconcile on this branch before
landing, as recommended. The sibling story
SEED-416#resume-the-selected-taken-story-from-the-toolbar landed on trunk
(`bf89668d4`..`520ddcb57`, closed in `4b378870f`) with its own versions of
concepts this branch built, and `git merge-tree` reports 32 conflicting
files against `origin/main`. Trunk plans 909, 912 and 913 build on trunk's
versions. Evidence: the execution review in the worktree's
`open-dough/evidence/retro-outcome-review.md`.

Internal change: merge `origin/main` into this branch (history-preserving,
no rebase). Keep trunk's version of each shared concept —
`SelectedStoryActions.tsx`, `storyStartGate.ts`, `storyReasons.ts`,
`storyLaunchHandoff.tsx`, `DashboardAction.tsx`, `StartLaunchTrigger.tsx`,
`SelectedKeptStart` — and move this story's behavior onto them: Backlog
Starts with their notes and descriptions, Inspect story and Notes for every
stage, the card removals, the whole-pixel row lines, the done-title read
from `doneStoriesRead.ts`, and the focused-detail keeper stop. Delete this
branch's duplicates (`storyCardIds.ts`, `storyLaunchedHere.ts`,
`StartLaunchButton.tsx`, `KeptStoryStart`, the `Icon.tsx` row button) and
fold in the stale `offersStart` name and the `StartLaunch.tsx` header.
Trunk's Taken behavior (kept Start, Open terminal, Follow up in the row,
and anything else its plan delivered) stays intact.

Unchanged behavior: every promise of slices 1–8 and of the landed Taken
story, with both stories' proof.

Proof: no conflict markers; this plan's mounted and e2e gate selections,
the landed Taken story's own new specs, `board-reading-keys` (CI run
46362514397 on `12f13f9a` failed it and one other dashboard-frontend case,
both owed here), and both typechecks pass on the merged tree.

Slice 9 result (30 November 2026, merge of `96e5335b4` left uncommitted):
trunk's owners hold both stories. `SelectedStoryActions.tsx` reads the
selected entry's stage (`selectedEntry.ts`) and renders, inside trunk's
`StartupFrame`, a Backlog story's Starts (`SelectedBacklogStarts.tsx`, on
`storyStartGate` plus `dependencyBlocksStart`), a Taken story's
`SelectedKeptStart` and Open terminal, Inspect story and Notes for both,
then Follow up; a Recently done story gets Notes only. `DashboardAction`
gained the row note (tooltip, no-hover note, `dashboard-action-noted`), and
`StartLaunchTrigger.tsx` holds the row's `DashboardStartTrigger` in place of
the now unused card trigger; `StartLaunch` takes a required trigger and has
a rewritten header. Answers show on the card for every stage. Deleted:
`storyCardIds.ts`, `storyLaunchedHere.ts`, `StartLaunchButton.tsx`,
`StoryStarts.tsx` (`KeptStoryStart`), `SelectedStoryStarts.tsx`, the
`Icon.tsx` row button, the card's quiet-actions group, dead launch-group
CSS, and trunk's `test-support/selectedStoryActions.ts`, folded into
`storyCardControls.ts` (mounted: `page-objects/storyActions.ts` now also
holds trunk's `selectedStoryAction`). `offersStart` is gone: the card
derives Taken itself and passes a dependency problem only for Backlog.
Proof: no conflicts or markers; both typechecks and lint pass; the whole
dashboard frontend group passed (341 files, 997 tests) after fixing 13
merge failures, including `board-reading-keys` and `board-paging:113` owed
from CI run 46362514397; the 232-spec e2e selection (`s9-e2e-files.txt`)
left one count failure (`auto-refresh-recovery`, the row's Follow up),
fixed and green on rerun. Overran the 15-minute clock (a reconciliation
of this size, as planned).

Slice 9 ran 20.7 active minutes (over its 15). Its refactor pass made the
launch answer id one definition in `storyReasons.ts`, showed the Taken kept
Start's note in the row like the Backlog Starts', and derived the selected
stage once (`selectedEntry.ts`, also used by `intentCiTarget.ts`). It
exposed a flaky `recent-stories.spec.ts:50`; the diagnosis record beside
this plan names the cause (the mounted heading click lacked a pointer
press, so a Side panel keeper outlived the selection and scrolled the Board
once the row grew) and the fix in `clickStoryHeading`. Proof on the merged
tree: the whole dashboard frontend group (341 files, 997 tests), the e2e
selection (236 specs) and both typechecks pass.

Trunk then landed SEED-416#find-recent-stories-from-the-toolbar; a second
merge of `4391cedab` conflicted only in `banner.css` (kept this story's
noted-action rules, dropped the moved Recent stories rules) and
`snapshotButtons.ts` (kept the selected-actions count under trunk's
`pageButtons`). Lint, both typechecks, the whole dashboard frontend group
(343 files) and 239 e2e specs (this plan's selection, trunk's new specs
and every reader of the row or the button count) pass.

## Execution complete

Product advice: The Dashboard action row now keeps the seed's promise: every
action on a selected story is in the toolbar, reads the Selected story, and
keeps today's Start gates; no Story card carries an action of its own. The
Backlog and Taken toolbar stories ran in parallel and each built its own row
code; slice 9 reconciled them on trunk's versions, so the rest of the
SEED-416 sequence (completed-story actions, startup protection, view
switches, Refresh) starts from one Selected story actions group. No priority
change. Follow-ups: give the row/card form choice in `StartSession` and
`StoryNotes` one representation; the touch-phone note spacing stays as is
unless the developer wants the mockup's tight packing; the row order puts
the kept Start before Open terminal, where the mockup puts Open terminal
first; Distribution Tests shard 2 headroom (trunk-wide) is a separate
rebalance decision.

## Proof and local gate

From the checkout root. Run long checks on an awake macOS machine on AC
under `caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md). Apply the
shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff, and carry this link into every
delegation brief. A delegated focused proof command starts with
`npm run --silent lint -- --authored &&`.

The local gate is the new and moved mounted specs, the e2e and mounted specs
that reach a story's Starts, Inspect story or Notes, and both typechecks.
Slice 1 records the exact consumer set. The commands below select it by
the page-object functions, so they still find it after slice 1 moves the
lookups. The full frontend and e2e groups are not the gate, and hosted CI
runs them after publication.

```sh
# Mounted: new specs and every mounted reader of the moved controls
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- $(grep -rlE 'storyStart\(|storyInspect\(|storyHideDetail\(|storyNotes\(|story-card-launch-page|story-startup-page|inspectedDetail\(|hideDetail\(|tapInspectStory\(|inspectionToggle\(|storyNotesControl\(|selected-story-' dashboard/frontend-tests --include='*.spec.ts' | sed 's|^dashboard/||')
# E2E consumers
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- $(grep -rlE 'storyStart\(|storyInspect\(|storyHideDetail\(|inspectedDetail\(|hideDetail\(|tapInspectStory\(|inspectionToggle\(|storyNotesControl\(|focusCanonicalRecord\(|expectStartNote\(|expectNoteTooltip\(|enabledStoryCardLaunchActions|/(launchStoryCardPage|startProgressPage|cursorSessionRecovery|responsiveStart|responsiveRecovery|keptStartJourney|storyReadinessAccessible|publishedFactsIsolationJourney|sharedObserverOpen|installedStoryCardPage|fileFollowUpPage|sessionFollowUpPage|startedAdHocSession|startedSessionTerminal|terminalVoicePage|voiceRecovery|heldCursorExecutions|cursorRunnerReplacement|cursorSessionReading|cursorUnconfirmedStop|feedbackMaintenanceDuePage)\.ts' e2e --include='*.spec.ts')
npm run typecheck:dashboard
npx tsc --noEmit -p e2e
```

Slice 1 replaces `storyStart(` here with the function names it actually
introduces, if they differ.

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| 1. Ready Backlog story → row offers Start execution, Start refinement, Inspect story, Notes; card has no action buttons | 2, 5 (offers); 4, 8 (card) | Mounted cases on the row; mounted card assertions; e2e launch journeys open the dialog from the row |
| 2. Two blocking dependencies → Start execution disabled and described; card keeps the sentence; Start refinement available | 2, 4 | Mounted case: disabled state and accessible description; slice 4's card assertion keeps the reason sentence |
| 3. Not assessed ready → Start execution offered with its note | 2 | Mounted case: enabled, described by "Not assessed as ready", dialog opens |
| 4. Selection A → B retargets; clearing removes the group | 2, 5 | Mounted cases: the dialog subject names B; group absent after clearing |
| 5. Recently done → row offers Notes; card has none; session controls stay | 5, 8 | Mounted case for the row; slice 8's card assertion; existing Recently done session specs in the e2e selection |
| 6. Phone width → icons with accessible names behaving as 1–2 | 2, 5 | Mounted cases at 390 px |

## Preparation review

Slice-plan refinement was not needed. Slices 2 and 4 each add one group of
controls with its own proof loop. Slices 3 and 5 each remove card controls
together with their consumers, because removing them first would break CI.
Slice 1 is the Structure that keeps those two removals to a page-object
change. The interim duplicate controls after slices 2 and 4 are accepted
trade-offs that slices 3 and 5 replace. No remaining slice-specific concern
was found. The consumer count is located but not settled, and slice 1 owns
that observation. Its result bounds slices 3 and 5 but changes neither
outcome. If slice 1 finds card-presentation readers too many for a
15-minute slice 3 or 5, it records them and execution splits that slice
under the sizing rule.
