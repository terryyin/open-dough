# Act on the selected completed story from the toolbar

**Identity:** SEED-416#act-on-the-selected-completed-story-from-the-toolbar

**Source:** [Act on the selected completed story from the toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#act-on-the-selected-completed-story-from-the-toolbar)

## Goal and scope

A developer can follow up on or review the selected Recently done story from
Dashboard actions, with the session entry continuing to own its own actions.
Use the [approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html)
for the Selected story actions group and responsive controls. Reuse the
group when another toolbar story has added it. The existing action row on
trunk can host either control independently of the Notes and Review changes
moves. Only whole-story Follow up and the whole-story review-state control
move here. Keep the Partially reviewed fact on its card.

## Current decisions

- [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  gives the page one project-qualified selected story and gives the Session
  entry its own scope. Resolve toolbar targets from that selection and the
  Board's Recently done projection. Key each action's confirmation or launch
  to its project and story, including callbacks that outlive a selection.
- Reuse the [Recently done projection](../../../dashboard/src/recentlyDoneView.ts)
  and its session placement, catalog revision and body reads. Share the
  projection where Board and toolbar compose. Resolve the selected entry
  from the listed records before paging applies. Keep card pagination and its
  read feedback based on its own shown records. Reuse a selected record's
  cached body and read it at the same pin when Follow up needs it. A missing
  selected entry supplies no completed-story actions.
- Reuse [existing review state](../../../dashboard/src/storyReviewStates.ts)
  and [reviewableSessions](../../../dashboard/src/recentlyDoneListing.ts) for
  the whole-story control and the card's partial fact. Use the same project
  store for session and story changes. Keep the existing deduplicated
  published/retained session treatment, confirmation and save feedback.
  The review control's return focus belongs to its original trigger.
- Reuse [StoryFollowUp and StoryFollowUpSession](../../../dashboard/src/FollowUp.tsx)
  with the pinned Done body and the existing filtered retained sessions used
  for eligibility. Reuse the present Start session dialog, attachment
  choices, launch request and handoff. The Intent follow-up lookup is a
  separate entry point with its own read timing. Keep its file, line, and
  comparison targets working when changing shared trigger presentation.
- Follow the North Star on
  [shared published Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  by carrying the Board's pin into Follow up and avoiding another refresh.
  Follow [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [acting as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Use the real ConfiguredDashboard via the existing mounted entry with typed
  published work, machine sessions and local review read/write substitutes.
  Use the real server in E2E for persistence, launch, and refusal proof.
  Keep E2E controls in their existing page-object owners. Add no support
  wrapper. Keep new action layout outside StartSession and use the existing
  row breakpoint. StartSession is 220 lines at the observed base.

## Decisive premises

Observations used the owned worktree at `edf123f13864`, macOS on AC,
Node 24.21.0 and Chromium, on 30 November 2026. Scratch changes were reverted.

| Premise and consumer | Observation and result |
| --- | --- |
| The real action row can use the Board's selected Done entry, pinned body and reviewable sessions. | A temporary shared projection fed both the Board and Dashboard actions. In the `selected-completed-toolbar-observation.spec.ts` mounted probe below, selecting A exposed the row action, marking it updated A's session entry and kept focus, Escape closed A's question, B showed its own state, and clearing B removed the action. A still-unread selected record acquired its named Follow up after the held body was released. Opening named its story and Escape returned focus to its launcher. The moved controls were absent from A's card. The initial two-case probe failed on the missing row action on trunk and passed with the move. |
| Paging is separate from the action target. | The same probe selected the 11th listed story after revealing it and clicked Show latest 10. The card left the DOM and both named toolbar actions stayed available using the same projected entry and read body. All 3 cases passed. |
| The existing review operations and session consumers have distinct, working outcomes. | The mounted baseline below crossed unread and failed bodies, story/group cancellation, touch affordances, session override, late completion, paired published and retained entries, and the sidebar's project-qualified cues. The E2E baseline crossed persisted saves, failed-save retry, refresh and another page reading the same local store. |
| Follow up already carries the chosen context and preserves why eligibility differs across entries. | On the baseline, the E2E Done story Follow up selected its retained session, launched, and observed the new request and session. A reopenable story withheld the offer. The second case observed notes delivered and marked sent. Mounted card membership and attachment cases kept story sessions separate from nested ad hoc follow-ups, and the session availability cases exercised their distinct follow-up source. |
| Sharing the Board projection preserves the project launcher and existing card placement. | The scratch move and the existing `dashboard-actions-start-session`, `board-paging-launch-dialog` and `recently-done-card-membership-transition-mount` specs passed together (13 cases). They exercised the right-edge project launcher, projects and views, Taken launch dialog dismissal and a follow-up's retained source card across a local state change. |

## Ordered slices

### 1. Existing review journeys explicitly select the story they operate

Type: Structure
Status: done
Estimate: 12 active minutes

Prepare the mounted and E2E whole-story review journeys for the selected
control. Make the story to act on explicit where the test drives the whole-story
control. The existing card action still performs the operation in this slice.
Keep card and session facts scoped to their own entries. Keep the comparisons
between two stories, save and cancel outcomes, focus, announcement, card order,
and sidebar assertions. Convert tests that currently mark an unselected card to
choose that card before the mark. Check that the operation itself preserves
the current selection.

Proof: run the affected review readers below. Their original save, reopen,
session and state assertions continue to distinguish their outcomes.

Accepted on 30 November 2026 against `a43efad9c41106edd82c4f79f29a978db6c7c5c8`
plus this uncommitted change. The card control still performs the operation.
Mounted journeys call `reviewCard.select`, which clicks the heading and waits
until `story-card-selected` is set, then `card.selected()` after the mark,
unreview, cancel, or escape. The session-only case in
`recently-done-session-review-mount.spec.ts` still sees that card unselected.
End-to-end persistence, failed-save, and refresh click `emptyArea` from
`storyCardSelection.ts` and assert `expectSelected`. The ad-hoc cue journey
already holds the story from its session row and only observes that selection.
`intent-done-retained-workspace.spec.ts` already chooses the card in
`selectDoneStoryInIntent` before the mark; its page object did not change.

Commands, all with `npm run --silent lint -- --authored &&` and
`caffeinate -s -i`, records under this worktree's Git evidence directory:

- Mounted `(recently-done-(review-state|session-review|review-appearance|review-coverage|review-cue)-mount)\.spec\.ts$`: `slice1-mounted-review.log.run.json` exit 0, 5 files, 28 tests. Refactor rerun `refactor-mounted-review.log.run.json` exit 0 at `--workers=1`.
- End-to-end persistence, failed-save, and refresh at `--workers=1`: `slice1-e2e-review-state.log.run.json` exit 0, 3 tests.
- Ad-hoc cue: `slice1-e2e-review-cue-ad-hoc-2.log.run.json` exit 0. The first run exited 1 because a second heading click cleared the selection.

### 2. Keep Dashboard actions mounted while the page shares the projection

Type: Structure
Status: done
Estimate: 12 active minutes

The parked lift already calls `useBoardProjection` from a child that exists
only after published work arrives, so `ConfiguredDashboardContent` changes
component type and the Start session button is a new element after Intent.
Keep one Dashboard actions component mounted across missing work and across
Board and Intent. The page still owns one projection when work is present,
and a Board mounted alone still owns its own. Leave Follow up and the
whole-story review control on the card.

Proof: `dashboard-actions-start-session.spec.ts` "Intent hides Dashboard
actions and the Board keeps its launcher when it returns" sees the same Start
session button. Membership and paging readers still pass.

Accepted on 30 November 2026 against `0a270b8fb3833c3706806156385b671d21e59562`
plus this uncommitted change. `ConfiguredDashboardContent` stays one component
and calls `useBoardProjection` on every render. Until published work arrives,
`ready` is false and the Board receives no projection. A Board mounted alone
still owns its own projection. Follow up and the whole-story review control
stay on the card. Trunk `b9de957180f7d104bd19cff8f6132c54fc3bc3fa` had landed
startup protection and Review changes on this action row; the local merge
`0a270b8fb` keeps `StartupFrame` around the selected story's actions and
passes `work` into `DashboardActions`.

The focused command, with `npm run --silent lint -- --authored &&` and
`caffeinate -s -i`, is recorded in `slice2-reconcile-proof.log.run.json`:
exit 0, 13 files, 43 tests, then `npm run typecheck:dashboard`. The filter
covers the launcher identity (`toBe(launcher)`), membership, paging, the
selected-story startup readers, and Review changes.

Refactor: the pass removed `completedStoryActions` and `selectedEntry`. Both existed only for
later toolbar slices, and slice 3 reads shown bodies through the existing
detail hook. `absentWork` stays, because a missing catalog does not read
bodies. The pass edited no tests. `npm run format` exited 0 and left the
files unchanged. The accepted command was not rerun: the Start session
button, shown records, paging, startup frame, and Review changes boundary
did not change. No further refactor candidate.

### 3. The shared projection reads each shown body once

Type: Structure
Status: done
Estimate: 12 active minutes

Shown records still read at their catalog revision. Selecting an already
visible record does not request that same body again. Project switch leaves
the review-state store keyed by project. A path set of requested bodies does
not by itself prove a repeated read of one file was skipped.

Proof: the catalog-revision reader in
`e2e/stories/recently-done-stories.spec.ts` and a mounted observation that
an already visible selection does not issue a second request for that body.
Preserve the project-switch and Board/Intent journeys already covered by
slice 2.

Accepted on 30 November 2026 against `62fa9d077ce5e05e3298eeaea1e5a335c8d49215`
plus this uncommitted change. No production file changed. `useDoneDetails`
already reads each needed body once at the catalog revision. The new mounted
test counts requests: `fixture.reads(fixture.nearPath)` is 1 after the first
10 titles show and still 1 after `boardReading.selectStory(nearDone.title)`.
`requestedBodies()` stays a path set and is not this proof. The catalog
reader's `doneReadsAt` still equals the catalog path plus the two shown
record paths. The review store was not edited; `useStoryReviewStates` keeps
`heldOnPagePerKey`, and slice 2's Board and Intent readers were not rerun.

Commands, both with `npm run --silent lint -- --authored &&` and
`caffeinate -s -i`, records under this worktree's Git evidence directory:

- Mounted `story-reference-done-reveal.spec.ts`: `slice3-visible-selection-body-read.log.run.json` exit 0, 1 file, 3 tests.
- End-to-end `stories/recently-done-stories.spec.ts` at `--workers=1`: `slice3-catalog-revision.log.run.json` exit 0, 2 tests. Load before it was 6.98, 5.84, and 4.83.

Refactor skipped. The change adds the request count on the existing fixture
and the subject spec. It introduces no production representation. `reads`
already counted requests for one path.

### 4. Review the selected completed story in the toolbar

Type: Behavior
Status: done
Estimate: 15 active minutes

When a Recently done story is selected and local review state is known, show
its Mark as reviewed or Reviewed in the toolbar. Preserve the card's partial
fact and its session review controls. Mark and unreview through the same
aggregate save operation. Keep partial and full status synchronized across
entries. Open the existing question, Cancel or Escape, confirm and encounter
a refused save with the appropriate keyboard/status feedback. When the
selection changes, an open question disappears and an outstanding save
continues for its original story. Neither moves focus to the new story's
control. Show the named, touchable icon and usable confirmation at phone
width. Remove the card's whole-story review control with the move.

Proof: retarget slice 1's review controls and run the mounted and E2E review
readers below. Add the missing selected/no-selection and target-switch
observations at the mounted frame. Keep held/unread body, keyboard, touch,
light/dark warning contrast and independent session/save tests. The new row
assertions must fail without the row control and the card absence assertion
must fail when the old control remains. A heading click toggles selection, so
a journey that already holds the story observes that selection instead of
clicking the heading again.

Accepted on 30 November 2026 against `ee57d9b529b628b2e823db60eb70eb2eb7b63c24`
plus this uncommitted change. `StoryReviewStateAction` is the toolbar control.
The card keeps `StoryReviewPartial`. No selection, and a selected story the
list does not hold, supply no toolbar review action. Switching stories drops
the open question and leaves the save on the story that started it.

Commands, with `npm run --silent lint -- --authored &&` and `caffeinate -s -i`,
records under this worktree's Git evidence directory:

- Mounted review, toolbar, launcher identity, and one body read: `slice4-mounted-review-2.log.run.json` exit 0, 8 files, 42 tests. The first run exited 1 (`slice4-mounted-review.log`); those failures were fixed before this run. After the unused `badge` prop was removed, `slice4-refactor-mounted.log` exit 0, the same 8 files and 42 tests, then `npm run typecheck:dashboard`.
- End-to-end, each `--workers=1`, exit 0: persistence, failed-save, refresh, ad-hoc cue, `intent-done-retained-workspace.spec.ts` (2 tests), and `story-review-completed.spec.ts`. Logs `slice4-e2e-persistence`, `slice4-e2e-failed-save`, `slice4-e2e-refresh`, `slice4-e2e-ad-hoc`, `slice4-e2e-retained-workspace`, and `slice4-e2e-story-review-completed`.
- `slice4-typecheck-dashboard-2.log.run.json` exit 0 after the terminal handler closed over `terminalSession`. `slice4-typecheck-e2e.log.run.json` exit 0.
- Selected Taken readers `selected-taken-.*\.spec\.ts$`: 4 files, 15 tests, exit 0, after that handler change.

Refactor: the toolbar tooltip stays on `ReviewStateControl`. `DashboardAction` would hide the review label on a phone and the tooltip on a wide page, and `DashboardActionButton` cannot keep this button's classes or question. The unused `badge` prop is removed. `PLAN.md` stays one file: the planning contract uses one executable plan, and it was already 319 lines at `ee57d9b5`. That is the file-size decision for this increment.

### 5. Follow up on the selected completed story in the toolbar

Type: Behavior
Status: done
Estimate: 15 active minutes

Selecting an eligible Recently done story offers Follow up in the row and
opens the existing composer for that story. Preserve context, chosen
attachments, request source and the launch-to-terminal handoff. Keep any
in-flight request associated with its original story. Verify an unread or
ineligible record, switching and clearing the selection, an older selected
story after paging collapses, and the named phone-width control. Remove the
whole-story Follow up button from the card with the move. Keep the nested
session and Intent entry points at their existing scopes.

Proof: exercise the real mounted row for offer and refusal, the dialog and
return focus, and the responsive button. Retarget the existing Done story
Follow up E2E journey through selection and the toolbar. Retain its
request, notes and launched-session observations. Verify the new row
assertion and the card absence assertion discriminate the move. Run the
session-specific and affected anchored Follow up readers below. A heading
click toggles selection, so a journey that already holds the story observes
that selection instead of clicking the heading again.

Accepted on 30 November 2026 against `e92ee7d62eeb82ddc5fcc69b4e88e1e7a1876fa3`
plus this uncommitted change. Toolbar Follow up is `StoryFollowUp` outside
`StartupFrame`, using the pinned body. The card no longer has that button.
Session Follow up and Taken Follow up stay. No selection, an unread body, an
ineligible record, and a story the list does not hold offer none. A failed
launch stays with the story that started it; the composer is modal, so a
selection change is observed after that dialog closes. Trunk
`178a61f8fd5d603a3e2ca5abfb5d2feefde99623` had put Recent stories at the front
of Dashboard actions and left those actions visible in Intent and the roster.
The local merge `e92ee7d62` keeps that row and this Follow up.

Commands, with `npm run --silent lint -- --authored &&` and `caffeinate -s -i`:

- Mounted follow-up, body count, launcher, membership, and Taken follow-up: `slice5-mounted-final.log.run.json` exit 0, 7 files, 37 tests, before the merge.
- End-to-end `stories/recently-done-follow-up.spec.ts` at `--workers=1`: `slice5-e2e-follow-up-final.log.run.json` exit 0, 2 tests. Load was 4.00, 4.25, and 5.24.
- After the merge, `slice5-reconcile.log` exit 0, 8 files, 42 tests, including Recent stories and "Dashboard actions stay below the banner in Intent", then `npm run typecheck:dashboard`. `npx tsc --noEmit -p e2e` exit 0.

Refactor skipped. Follow up reuses `StoryFollowUpSession`. The files stay under 250 lines. `intent-story-follow-up.spec.ts` was not rerun: anchored Follow up does not pass `inDashboardActions`.

## Execution complete

Product advice: No backlog change. Near-future direction is intent protection and the cost of the tests that hold it. This story keeps that split, and the remaining toolbar outcomes already have their own queue entries. Nothing from this delivery reorders that queue or adds a story.

CI repair of `56642c25530b595419b4475cee32ed3031190980`: a mounted projection kept the previous project's settled done bodies, and a still-selected story past the first ten was read on a fresh window. Returning to a project forgets those bodies on that render. The off-page record joins the one body read only after Show latest 10. Intent coverage, Show latest 10, the progressive read journeys, and toolbar Follow up passed on this tree. Shard 1's suite timeout on that run was the 450-second deadline cutting off `e2e/launches/agent-launch-unconfirmed-input.spec.ts`, with no named assertion. Diagnosis: `diagnosis-intent-and-progressive-reads.md`.

CI repair of `c1b3ac74380b0978e1a1ab5dee07cee594914b0e`: Partially reviewed is a span, and the quiet Story actions group was hidden whenever it held no button. The group stays visible when it holds that fact. A card with neither a button nor that fact still shows no group. The inspection-height check no longer asks ten quiet cards to outgrow the open purpose; the file's other check still requires ten cards to reach below the shown Board. Refactor skipped: the hide rule and the fact's class are the only representations of that visibility. Diagnosis: `diagnosis-partial-review-on-card.md`.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into delegation or repair. Apply selected MakeMe and page-object
conventions before test edits. A delegated focused command begins with
`npm run --silent lint -- --authored &&`. Keep default test timeouts.
Run long commands from a fully awake Mac on AC under `caffeinate -s -i`
per [AGENTS.md](../../../AGENTS.md).

Preparation baselines passed 55 mounted cases and 5 E2E cases:

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- '(recently-done-(review-state|session-review|review-appearance|review-coverage|card-membership|card-membership-transition|review-cue)-mount|follow-up-(availability|note-handoff|session-choices)|dashboard-actions-start-session)\.spec\.ts$' --reporter=line
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- --workers=1 --reporter=line \
  stories/recently-done-follow-up.spec.ts stories/recently-done-review-state-persistence.spec.ts \
  stories/recently-done-review-state-failed-save.spec.ts stories/recently-done-review-state-refresh.spec.ts
```

The scratch probe used the mounted command with
`selected-completed-toolbar-observation\.spec\.ts$` as the filter. The
project-launcher preservation run used
`(selected-completed-toolbar-observation|dashboard-actions-start-session|board-paging-launch-dialog|recently-done-card-membership-transition-mount)\.spec\.ts$`.

Re-run the installed consumer trace on each actual diff. The preparation trace
searched `StoryReviewStateAction`, `StoryFollowUp`, `Story actions`,
`Partially reviewed`, `Unreview this story?`, `doneStoryReviewPage` and
`recently-done-review-state-mount-page`. Follow these observed boundaries:

| Effect and reached reader | Disposition and signal |
| --- | --- |
| Shared Board projection, body and paging | Run the mounted project launcher, paging, card membership and membership transition readers. They observe visible column/page state, source card identity, list order, and launch placement. Include affected record-read and selection consumers from the actual diff. |
| Moved whole-story review trigger | Run all mounted review-state, appearance, coverage, session review and sidebar review-cue readers. Repoint the whole-story commands in `doneStoryReviewPage.ts` for the E2E persistence, failed-save, refresh, retained-workspace and reviewed-cue journeys. Keep their independent storage, comparison, retry and session assertions. |
| Moved whole-story Follow up trigger | Run Done card membership, mounted availability, attachment choices and note handoff readers plus the E2E Recently done Follow up journey. Preserve the refusal/eligibility condition and observe actual submitted sources and chosen attachments. |
| Session entry and other details around the changed cards | Replay the mounted `intent-session-review-opening.spec.ts` for the exact retained and published session comparisons, the E2E `recently-done-sessions-review-cue-ad-hoc.spec.ts` for report and review scope, and an existing Session details entry journey reached by the layout. If the shared launcher changes, replay the file/line and comparison Follow up journeys using it. |
| Generic Follow up matches | Exclude server helpers whose request shape and handling stay unchanged, the Taken-only card action scans, and historical guidance. Replay references to `doneStoryReviewPage.ts` only when they operate the moved controls or read the changed card grouping. Review launch and Notes consumers when sibling changes have moved them into this row. |

Run the affected mounted and E2E readers and new scoped cases at their
slice boundary. Run `npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e`
for the changed UI and page-object contracts. Apply post-change refactoring
before each publication. Hosted CI owns the full groups.

| Seed example | Owner | Observation |
| --- | --- | --- |
| 1. Eligible story Follow up, source attachments and separate session Follow up | 5 | Mounted toolbar and card offers and E2E dialog, request and launched session |
| 2. Partial review, aggregate save and unreview, cancel/refusal and a changed selection | 4 | Mounted review state, focus and announcements, E2E persistence, refusal and retry |
| 3. Held body, older selection and clearing it | 3, 4, 5 | One pinned projection, actual held body release, collapse and clearing in mounted Board |
| 4. Responsive controls and independent session destinations | 4, 5 | Named icons activate at phone width; retained session entry and comparison journeys |

## Preparation review

Additional slice-plan refinement was unnecessary. The two preparatory slices
isolate consumer setup and the shared read seam. Each action move then owns
its own proof and removes its duplicate in the same slice. Both use one
selected entry, and the existing domain rules decide each offer. No
slice-specific concern remained after the mounted observations and baseline
review.

## Learnings

- A heading click toggles the selected story. Slice 1's ad-hoc end-to-end journey already selects the story from its session row, and a second click cleared it. Later slices observe an existing selection instead of clicking again.
- Slice 1 used 15.3 active minutes and overran the 15-minute limit. The assumption that naming the story in the existing review journeys would fit that limit failed after the promises were already met. The completed test change stayed.
- Slice 2 used 16.1 active minutes and is the story's second overrun. The story stays one story: slice 1's published test change is not a user-visible outcome that can close on its own, and the goal, examples, and scope are unchanged. The failed assumption is that lifting the projection and proving every preserved read fit in one slice. Sharing it by switching component type when work arrives remounts Dashboard actions, so `dashboard-actions-start-session.spec.ts` line 147 sees a new Start session button after Intent. The unfinished lift stays in the working tree. The old slice 2 is replaced by slice 2 (stable mount) and slice 3 (one body read).
- The narrowed slice 2 finished in 13.4 active minutes. Trunk had protected the selected story's actions with `StartupFrame` and shown Review changes only after published work arrives. The story branch merges that trunk before publishing the shared projection, and the same launcher, startup, and Review changes readers pass. The toolbar does not receive a completed-story target until the slice that moves each control.
- Slice 3 used 6.9 active minutes. The shared projection already read each shown body once. The proof that matters is a request count for that file, not the set of paths.
- Slice 4 used 16.9 active minutes and is the story's third overrun. The story stays one story. Slices 1 to 3 do not put a review or follow-up control in the toolbar, so they are not a place to close. The goal, examples, and scope are unchanged. The failed assumption is that moving the review control and proving both the mounted readers and the existing end-to-end journeys fit in one slice. The move and the passing mounted proof stay in the working tree. The end-to-end journeys publish with that move, because they have no separate outcome and an unrun retarget would be the CI state.

## Execution

- Mode: story-branch
- Identity: SEED-416#act-on-the-selected-completed-story-from-the-toolbar
- Publisher ID: dashboard-territory.local-open-dough
- Agent: Maria-chan
- Workspace: `/Users/terryyin/git/open-dough/.worktrees/act-on-the-selected-completed-story-from-the-too` (created for this identity)
- Branch: `cursor/act-on-the-selected-completed-story-from-the-too`
- Starting revision: `b914fd43d764ffff7bebff08b73746674ff859ef`
- Remote: origin
- Trunk: main
- Integration checkout: `/Users/terryyin/git/open-dough`
- Published: `c1b3ac74380b0978e1a1ab5dee07cee594914b0e` on `origin/cursor/act-on-the-selected-completed-story-from-the-too`. Previously published base for the next increment: that SHA. The local trunk merge `7b5e239e140755eab2852b4fb140cae65f7e3706` keeps the Backlog toolbar with this story and is an ancestor of that publication. Suffix base: `a43efad9c41106edd82c4f79f29a978db6c7c5c8`. The Take `a43efad9c41106edd82c4f79f29a978db6c7c5c8` remains an ancestor of `origin/main` and stays `pendingCi: unobserved`. Observer: `/tmp/dough-ci-501/watch-oME3FM`, reused. Do not pass landing context on this story branch.

Slice 1 expensive proof, recorded before launch on 30 November 2026: this Mac has 16 cores, is on AC power, and showed load averages 9.20, 6.25, and 4.94. Another worktree was running one dashboard frontend file, and `start-the-selected-backlog-story-from-the-toolba` was running a broad end-to-end suite. Decision: run this slice's focused mounted review readers, then its three review-state end-to-end files at `--workers=1`, under `caffeinate -s -i`. Leave the broad suite to hosted CI. Reconsider if sustained load exceeds the core count or a run fails from contention. The slice implementer owns the commands. Logs go to this worktree's Git evidence directory, which the test runner does not clear.
