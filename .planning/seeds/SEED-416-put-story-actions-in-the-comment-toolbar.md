---
id: SEED-416
status: active
planted: 2026-11-20
planted_during: Requested one place for Dashboard story actions
trigger_when: a replacement story is selected from the product backlog
scope: eight stories
---

# SEED-416 — Dashboard action toolbar and review navigation

## Why this matters

Dashboard developers looking at one project currently use the banner for
perspectives and recent stories, the project row for Start session and Refresh,
and individual story and session cards for other actions. The approved design
gives developers one predictable place to act on the project or the selected
story. Review is an action that opens the appropriate scope. Controls for a
specific Recently done session stay with that session.

## Alternatives and decision

Keeping the current layout would preserve familiar entry points and require no
change. Moving only the two original story actions would improve discoverability
for completed stories but leave project launches, the story finder, and two
separate ways into review. A developer can already use the existing Intent
selector and card controls manually, but that still requires locating the right
entry point and choosing the right scope. The approved toolbar addresses that
navigation problem across Backlog, Taken, and Recently done. First establish
the toolbar with a real project launch. Then test the more consequential
assumption that one review action makes both project and story reading easy
to reach before retiring the selectors.

Effort estimates are relative. S covers a local behavior with focused proof.
M covers one end-to-end outcome across related Dashboard responsibilities and
their proof. L spans multiple workflows or a broad navigation conversion.
These are hypotheses for refinement and carry no time commitment.

## Ordering and scope reduction

Keep the block at the original backlog position. Project launch gives the
responsive toolbar a working purpose in the first increment. Scoped review
then validates the shared entry point while users can still use the old
selectors. Backlog, Taken, and Recently done yield independently useful
selected-story operations in workflow order. Story finding and the Board
return complete the navigation change once its ADR clauses are resolved.
Removing manual Refresh can come last. If scope must shrink, discuss deferring
Refresh first, then the selected-completed-story action move. Retain working
review access at each stopping point.

## Open decision

[ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
currently describes perspective-based UI navigation and the banner bookmark.
Resolve the applicable clauses through the human-owned ADR process before
planning the story finder and view-selector retirement for execution. The
approved design retains the shared review scope and the distinct Development
and Product intent concepts. Review itself can gain a shared entry while the
existing selectors still work.

## Shared design evidence

[Approved interactive Dashboard toolbar mockup](SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
It shows the intended end state, with sample story and session data. As each
Slice Plan is written, link to this same file and carry only the relevant
behavior into that plan. Keep the file through individual story wrap-ups
while any of the eight outcomes remain to be implemented. In the final
wrap-up after the complete design has landed, remove the mockup and its spent
planning references. Git retains its history.

## Story decomposition

<a id="put-story-actions-in-the-comment-toolbar"></a>

### Start a project session from the Dashboard toolbar

**Identity:** SEED-416#put-story-actions-in-the-comment-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/900-start-a-project-session-from-the-dashboard-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"35bd3e917e3260fcbbfe427bcb040a3b005a1d8e9fb66f6f8409555f577aa0c9","plan":"7c3ff5fc9eb71da472740c9f751dd2f5cb7b849ee49596f938eefc24a7d9be85"}}
```

**Goal.** A developer looking at a project's Board starts a project session
from one predictable action row beneath project selection, rather than from a
button inside the Board's status rows. The row gets a real purpose in this
first increment, and the later stories in this seed add their actions to it.

**Scope.**

- *Required behavior.* A **Dashboard actions** row sits directly below the
  banner's project selection whenever the Board shows, outside the Board's
  own content. **Start session** is at its far right, with or
  without a selected story. It opens the existing Start session dialog for the
  selected project, and the launch then proceeds as today: the starting
  answer or launch problem reads in whole words directly beneath the row
  and remains the button's description, and the terminal opens from it. On wide screens each
  action shows its text beneath its icon. On narrow screens it shows only the
  icon, keeps its accessible name, and shows that name in the styled tooltip
  on hover or keyboard focus, as other icon-only controls do.
- *Moved entry.* The project row loses its Start session button. Near-future
  direction, the feedback maintenance line, the badge legend, Checked time,
  and Refresh stay in that row.
- *Scope limits.* The row holds only Start session in this story. Review
  changes, selected-story actions, and the Recent stories control arrive
  with the later stories in this seed. The Development and Intent selectors
  and the banner's Recent stories bookmark stay as they are. Intent and the
  agent roster do not show the row. Card, session, and line Follow up
  launches keep their current places.

**Key examples.**

1. A wide Board with no selected story: the action row under project
   selection shows Start session at its far right, with its text under the
   icon. Pressing it opens the Start session dialog for that project.
2. A Taken story is selected: Start session is still at the row's far right
   and opens the same project-level dialog, not one for that story.
3. After an accepted start, "Starting a session in Open Dough… Local startup
   in progress." appears beneath the row, and the terminal opens from Start
   session as today. A refused start shows its launch problem there instead.
4. At a phone width, Start session is an icon at the row's right end. Its
   accessible name still names the project, and hovering or focusing it
   shows that name in the tooltip.
5. The project row shows Near-future direction, Checked time, and Refresh,
   with no Start session button.

**Considered.** Moving Near-future direction and Checked time into a new
strip under the row, as the mockup does, is layout change that this launch
does not need.

<a id="review-the-current-scope-from-the-toolbar"></a>

### Review the current scope from the toolbar

**Identity:** SEED-416#review-the-current-scope-from-the-toolbar
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-416#review-the-current-scope-from-the-toolbar","dependencies":[{"supplier":{"identity":"SEED-416#put-story-actions-in-the-comment-toolbar","href":"seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#put-story-actions-in-the-comment-toolbar"},"implementation":"required","rationale":"Review changes joins the action row that the first story places below project selection, with its wide and narrow forms. Building that row here would take over the first story's approved outcome while another agent prepares it, and the two would compete for one layout.","condition":"The Dashboard action row is published on trunk directly below project selection, with Start session at its far right and its wide and narrow forms.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/899-review-the-current-scope-from-the-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"50efc52af02148a387517230c9aafb6dca4491ec80f257f2db849b83dd6cede6","plan":"82a30ffa9c16be73d01dc4a0af16c9fe223b427580c98ff77040ecbc5bd3ae5e"}}
```

**Goal.** A developer on the Board reaches the right review from one place:
the selected story's whole-story changes, or the project's Intent when no
story is selected. This tests the seed's riskier assumption, that one review
action is enough, before the later Board-return story removes the
Development and Intent selectors.

**Scope.**

- *Required behavior.* **Review changes** sits on the left of the Dashboard
  action row, which the first story in this seed adds. With a story selected,
  it opens that story's whole-story review in Intent, the same opening
  a card's Review changes does today. That opening starts at the first
  changed file, or the story's header explains that no comparison is
  available. With no story selected, it shows Project Intent, as choosing
  the Intent selector does. Project Intent keeps the reading place and view
  the page already keeps. At narrow widths the action follows the row's
  icon form and keeps its accessible name.
- *Moved entry.* Taken and Recently done Story cards lose their whole-story
  Review changes button. The toolbar is the Board's one whole-story entry.
  **Review session changes** on a session entry still opens that session's
  scope.
- *Scope limits.* The Development and Intent selectors, the perspective URL,
  and Back to Board stay as they are. The Board-return story owns them. This
  story does not add a pressed state while review is open, and it does not
  change Intent's own reading or comparisons.
- *Boundary assumption.* The first story's action row is on trunk before
  this story starts. The dependency below records that.

**Key examples.**

1. A Taken story with a published comparison is selected. Pressing Review
   changes opens Intent at that story with its first changed file shown.
   This is the cumulative diff, not a session's.
2. A Backlog story with no landed run is selected. Pressing Review changes
   opens Intent at that story, and its header says "No comparison is
   available." Its card never offered Review changes.
3. No story is selected after the developer read a file in Project Intent
   and returned to Development. Pressing Review changes shows Project Intent
   at that same file and view.
4. Review session changes on a Recently done session opens Intent at that
   session's scope, as today. The story card around it has no Review changes
   button.
5. At a phone width, Review changes is an icon with its accessible name and
   behaves as in examples 1–3.

**Considered.** Keeping the card buttons beside the toolbar would avoid one
extra selection click, but it would leave two whole-story entries and fail the
seed's one-place goal. Building a new in-page reader like the mockup's would
duplicate Intent. The Board-return story owns retiring the perspective.

<a id="start-the-selected-backlog-story-from-the-toolbar"></a>

### Start the selected Backlog story from the toolbar

**Identity:** SEED-416#start-the-selected-backlog-story-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer can see how to prepare or start a queued story
  and understand why its execution is unavailable.
- **Evaluation.** Selecting a Backlog card puts Start execution,
  Start refinement, and applicable Inspect story and Notes in the toolbar.
  Start execution stays visible and explains its disabled state until the
  story is ready and all existing launch gates allow it. Start refinement
  and the other actions follow their own availability. Switching or clearing
  selection removes the previous story's actions.
- **Effort hypothesis.** M, medium confidence, assuming existing readiness,
  dependency, and launch evidence can explain the blocked state together.
- **Safe stopping point.** The developer can launch or inspect the correct
  Backlog story through one entry point. Dependency and startup facts stay
  visible and existing session controls keep their owners.

<a id="resume-the-selected-taken-story-from-the-toolbar"></a>

### Resume the selected Taken story from the toolbar

**Identity:** SEED-416#resume-the-selected-taken-story-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer can return to the current work on a Taken story
  from the same place they use other selected-story actions.
- **Evaluation.** Selecting a Taken story with a current terminal offers
  Open terminal in the toolbar and opens that session. Applicable Inspect
  story, Notes, continuation, and story Follow up are available there under
  their existing prerequisites. Selection changes retarget the toolbar.
  Closing the terminal preserves the selected story, and an already-open
  terminal still refers to its own session when another story is selected.
- **Effort hypothesis.** M, medium confidence, assuming the existing current
  session and continuation rules identify the action to present.
- **Safe stopping point.** The primary Open terminal action for the current
  session is in the toolbar. Session facts and other controls for specific
  sessions stay with their entries.

<a id="act-on-the-selected-completed-story-from-the-toolbar"></a>

### Act on the selected completed story from the toolbar

**Identity:** SEED-416#act-on-the-selected-completed-story-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer can follow up on or record a review of the
  whole completed story while retaining access to individual session work.
- **Evaluation.** Selecting a Recently done story shows its eligible Follow
  up, Notes, and story review-state action in the toolbar. Follow up opens
  that story's existing context dialog. Clearing selection removes these
  controls. On a nested session, Read final report, Mark as reviewed,
  Review session changes, Follow up, and Session details still act on
  that session. The existing relationship between session and story
  review states remains observable.
- **Effort hypothesis.** M, medium confidence, assuming existing
  eligibility and review-state semantics carry across the action move.
- **Safe stopping point.** The developer has a single home for whole-story
  commands and every session journey remains reachable from its entry.

<a id="find-recent-stories-from-the-toolbar"></a>

### Find recent stories from the toolbar

**Identity:** SEED-416#find-recent-stories-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer can return to the current story or pick a
  previous one while staying oriented to the action row.
- **Evaluation.** The crosshair replaces the banner bookmark. It reveals an
  offscreen selected story and opens Recent stories when the selected story
  is already visible or there is no selection. Choosing a recent story
  reveals it. Choosing Whole project clears the selection. The control
  works with keyboard and touch at both toolbar widths.
- **Effort hypothesis.** M, medium confidence, assuming existing reveal,
  history, and project-switch behavior can be reused.
- **Safe stopping point.** Selection, reveal, recent-story navigation, and
  the whole-project choice work with the current Board and reader. Resolve
  the banner bookmark clause of ADR 0008 before executable planning.

<a id="return-to-the-board-without-view-switches"></a>

### Return to the Board without view switches

**Identity:** SEED-416#return-to-the-board-without-view-switches
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-416#return-to-the-board-without-view-switches","dependencies":[{"supplier":{"identity":"SEED-416#review-the-current-scope-from-the-toolbar","href":"seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar"},"implementation":"required","rationale":"The current selectors are the fallback route to project review. Removing them before the shared action ships would strand that workflow.","condition":"The shared Review changes action is published and opens the selected story comparison or the existing project Intent and repository browser with no selected story.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer uses the Board as the starting workspace and
  can go into review and return without choosing a global view mode.
- **Evaluation.** The Development and Intent selectors are gone. Review
  opens from the toolbar or a session-specific entry. Back to Board returns
  to the project and story context. Existing supported destinations and
  meaningful bookmarked URLs still open the correct content.
- **Effort hypothesis.** M, low confidence, assuming the prior story
  delivers the shared review entry. Check old perspective URLs and
  history, settings and story references during refinement. Resplit around
  an observable compatibility journey if that work exceeds M.
- **Safe stopping point.** Remove navigation code, tests, and documentation
  whose only responsibility was the retired selectors. Keep proof of
  supported destinations and shared review. Resolve the UI navigation
  clauses of ADR 0008 before executable planning.

<a id="rely-on-automatic-dashboard-refresh"></a>

### Rely on automatic Dashboard refresh

**Identity:** SEED-416#rely-on-automatic-dashboard-refresh
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer relies on automatic updates and can tell when
  the project was last checked without pressing Refresh.
- **Evaluation.** The page retains last-checked status and responds to a
  newly published revision through its automatic check. There is no manual
  Refresh control.
- **Effort hypothesis.** M, low confidence, if removing the manual path
  affects both client and server contracts. It may be S if every backend
  path is shared with automatic checks.
- **Safe stopping point.** Remove manual-only code, proof, and documentation.
  Remove a backend entry point only when its consumer check establishes it
  is unused. Keep the automatic check and its proof.
