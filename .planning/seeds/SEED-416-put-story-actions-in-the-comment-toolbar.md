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
perspectives and recent stories, the Dashboard actions row for Start session,
the project row for Refresh, and individual cards for other actions. The approved
design extends Dashboard actions so developers can act on the project or selected
story from one place. Review opens the appropriate scope. Controls for a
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

<a id="review-the-current-scope-from-the-toolbar"></a>

### Review the current scope from the toolbar

**Identity:** SEED-416#review-the-current-scope-from-the-toolbar
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-416#review-the-current-scope-from-the-toolbar","dependencies":[{"supplier":{"identity":"SEED-416#put-story-actions-in-the-comment-toolbar","href":"seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#put-story-actions-in-the-comment-toolbar"},"implementation":"required","rationale":"Review changes joins the action row that the first story places below project selection, with its wide and narrow forms. Building that row here would take over the first story's approved outcome while another agent prepares it, and the two would compete for one layout.","condition":"The Dashboard action row is published on trunk directly below project selection, with Start session at its far right and its wide and narrow forms.","state":"satisfied","resolution":{"revision":"3402031637578948f0e57533adbf318e8f151220","path":".planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#put-story-actions-in-the-comment-toolbar","summary":"The integrated Board renders Dashboard actions directly beneath the project banner and Start session at its right edge. The maintained dashboard-actions-start-session cases observe text beneath the icon on wide pages and the named icon and tooltip on narrow pages. Both planned slices, full mounted proof, and execution branch CI passed before this integration.\nCondition satisfied: The Dashboard action row is published on trunk directly below project selection, with Start session at its far right and its wide and narrow forms.\nAccepted integration: 344af0d262aec56462a1d2a095913ef0fa3b536c on origin/refs/heads/main."}}]}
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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/904-start-the-selected-backlog-story-from-the-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"0d9c93c5215e13dcb9e09ce4e2d6a5a796ab033556cb5dc2c657993c53af5ca3","plan":"76231fcca73bf31d7604c7b84af66062fb0e9b9257db36f59607493ddc85a140"}}
```

**Goal.** From the Dashboard action row, a developer can prepare, start,
inspect, or annotate the story they selected, and can see why a Backlog
story's execution is unavailable. Inspect story and Notes become
selected-story actions for every stage, so a card holds the story's facts and
its own session entries, and the toolbar holds the story-level commands.

**Scope.**

- *Required behavior.* When a Backlog story is selected, the Selected story
  actions group in the Dashboard action row offers **Start execution** and
  **Start refinement**. They open the same dialogs as today's card Starts,
  with the same notes, kept-start resumption and answers. When any story is
  selected (Backlog, Taken, or Recently done), the group also offers
  **Notes**. For Backlog and Taken stories it also offers **Inspect story**,
  which opens or hides that card's detail and makes it visible. The label
  switches to Hide detail as it does today. Changing or clearing the
  selection retargets or removes the group. At narrow widths each action
  uses the row's icon form and keeps its accessible name.
- *Availability.* The toolbar Starts keep today's gates. A blocking
  dependency or unreadable dependency facts disable Start execution. An open
  session, unread launch evidence, or a startup in progress disables both
  Starts. Each disabled Start stays visible and is described by its reason.
  Not being assessed ready does not disable Start execution: it stays
  offered with its "Not assessed as ready" note, which keeps the planless
  launch route available through the dialog's instructions. While the
  selected story starts up, its toolbar actions are disabled and described
  by the startup status, as the card's actions are today.
- *Moved entries.* Backlog cards lose their Start execution and Start
  refinement buttons. Story cards in every stage lose their Inspect story
  and Notes buttons. Cards keep the facts that explain availability:
  preparation and readiness badges, dependencies with their unavailable
  reason, startup status, launch answers, and session entries with their
  own controls.
- *Scope limits.* The Taken card's kept-execution Start, Open terminal, story
  Follow up, and the Recently done story actions belong to the Taken and
  Recently done stories. This story does not change launch dialogs, launch
  gates, eligibility derivation, or story detail content.

**Key examples.**

1. A refined, ready Backlog story with no dependencies is selected. The
   toolbar shows Start execution, Start refinement, Inspect story and Notes.
   Start execution opens that story's execution dialog. The card itself has
   no action buttons.
2. A Backlog story blocked by two dependencies is selected. Start execution
   is visible but disabled, described by "Execution unavailable: 2 blocking
   dependencies…". The card still shows the dependencies and that sentence.
   Start refinement remains available.
3. A refined Backlog story that is not assessed ready and has no dependencies
   is selected. Start execution is offered with "Not assessed as ready", and
   a skip-planning instruction can be given in its dialog.
4. Story A is selected and then story B is selected. The toolbar acts on B.
   Clearing the selection removes the Selected story actions group.
5. A Recently done story is selected. The toolbar offers Notes. Its card has
   no Notes button, and its session entries keep their own controls.
6. On a phone-width page, the selected Backlog story's actions are icons with
   their accessible names and behave as in examples 1–2.

**Considered.** Disabling Start execution until the story is assessed ready,
as the earlier summary suggested, would remove the planless launch route
from the Dashboard. The developer kept today's gates (2026-11-30). Moving
Inspect story and Notes only for Backlog would leave stages behaving
differently until the sibling stories land. The developer chose to move
them for all stages here.

<a id="resume-the-selected-taken-story-from-the-toolbar"></a>

### Resume the selected Taken story from the toolbar

**Identity:** SEED-416#resume-the-selected-taken-story-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/907-resume-the-selected-taken-story-from-the-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e543ecc6eeabfd4900ec9baf0864f55bbc238ccfbec630b98a98a90d39fd509f","plan":"62d4090b1601ddc6a262b488725dd2766b486b82ca666799007286aaa4e3e8d4"}}
```

**Goal.** A developer can return to work on the Taken story they selected
using the Dashboard action row. The same row gives them the existing ways
to resume a kept execution start or follow up on the whole story.

**Scope.**

- **Open terminal** opens the newest open session of the selected Taken
  story that offers terminal access under the existing session access rule.
  The row replaces that session's Open terminal button on the Taken card.
  Its entry keeps its facts and other controls. The other session entries,
  including Done history, keep their own access and session actions.
- **Start execution** resumes the selected story's kept execution start in
  its saved workspace. The existing open-session, launch evidence, and
  startup gates still apply. The same dialog carries the kept start's
  settings and notes. The story card keeps its launch answers, startup
  status, and session entries.
- **Follow up** uses the existing whole-story dialog and Taken story
  context. It stays available under the existing rule that none of the
  story's kept sessions, including its Done history, offers a terminal.
  A session-specific Follow up stays on its own entry.
- The commands follow the current selection and use the row's named icon
  form on narrow screens. Closing the Side panel keeps the selection.
  Changing the selection leaves an already-open terminal on the session it
  was opened for.
- Inspect story and Notes for all stages belong to the Backlog sibling.
  The Recently done sibling owns its whole-story actions. Session access,
  launch eligibility, and workspace policy stay with their existing owners.

**Key examples.**

1. A Taken story has two attachable open sessions and a newer open session
   whose conversation is unavailable. Selecting it offers Open terminal
   for the newer attachable session. That entry displays its facts and
   Session details. The older attachable session can still be opened from
   its own entry.
2. With story A's terminal open from the row, selecting story B retargets
   the row while A's terminal stays attached. Closing the panel leaves B
   selected. If A is still selected when the panel closes, focus returns
   to the row's Open terminal. Clearing the selection removes these
   Taken commands.
3. A machine kept a Taken story's execution start after a refused launch.
   Selecting that story offers Start execution and the card still explains
   the refusal. Starting through the row resumes the saved workspace and
   lists the session on its story card. If the story already has an open
   session or launch evidence is unread, the kept Start is disabled and
   its reason remains available.
4. A retained Done session for a Taken story can still open its terminal
   from the session entry. When its conversation becomes unavailable,
   selecting the story offers Follow up in the row. The dialog names the
   Taken story, while Follow up on the session still names the session.
5. At phone width, Open terminal, kept Start execution, and Follow up
   appear as named icons when applicable and open the same destinations.

<a id="act-on-the-selected-completed-story-from-the-toolbar"></a>

### Act on the selected completed story from the toolbar

**Identity:** SEED-416#act-on-the-selected-completed-story-from-the-toolbar
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/909-act-on-the-selected-completed-story-from-the-toolbar/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d4e4d0cb450ef659efe088455986a06bee22fb6d5d1ef6cfb4965c3b32129499","plan":"afb7d36067f65d3a73b04e049416305424283771ec9fd155785d6837635716f2"}}
```

**Goal.** A developer can select a completed story and follow up on it or
record its review from the Dashboard action row. Each session entry still
lets the developer act on that session.

**Scope.**

- The row's **Selected story actions** group shows the selected Recently done
  story's eligible **Follow up** and **Mark as reviewed** or **Reviewed**
  beside **Notes** when the Backlog sibling's Notes move is present. Move
  these two whole-story controls from the card. The group follows the
  project's current selection, even when paging hides its card. Clearing the
  selection or selecting another stage removes the completed-story controls.
  At narrow widths their icons keep accessible names and tooltips.
- Follow up continues to need readable story context. It is offered under the
  existing session-access rule, so a conversation that can still be opened
  remains available on its session entry. Follow up opens the existing dialog
  with the selected story's context, eligible session choices and waiting
  notes, and Start uses that story as the source.
- The whole-story review control uses the published story identity even while
  the story body is unread, once the project's local review state is known.
  Marking the story covers its current reviewable sessions. Reviewing one
  session changes that session's mark and updates the aggregate story state.
  **Partially reviewed** stays readable as a story fact. **Reviewed** asks
  before unreviewing the story and its sessions. Preserve save feedback and
  keyboard return when the same story remains selected. A question or pending
  save for one story cannot act on another selection.
- Session-specific Read final report, Mark as reviewed or Reviewed, Review
  session changes, Follow up, and Session details stay on their entries under
  their existing rules. The sibling stories own Notes, whole-story Review
  changes, the story finder, and changes to Board and Intent navigation.

**Key examples.**

1. A completed story with a readable record and no reopenable conversation
   is selected. Follow up opens its whole-story dialog. Starting with a
   chosen session and waiting note uses that story and the chosen attachments.
   A story with a reopenable conversation offers its session entry's access
   instead. The session entry's own Follow up, when eligible, names the session.
2. A selected story has two completed sessions and one is reviewed. The
   card shows Partially reviewed and the toolbar offers Mark as reviewed.
   Marking the story updates both entries. Reviewed asks before unreviewing
   them. Cancel or Escape keeps the saved state. A failed save leaves the
   last saved state and reports the failure. Selecting another story brings
   that story's control and state.
3. A story is selected by its catalog identity while its body is still being
   read. Mark as reviewed is available once review state arrives. Follow up
   becomes available when readable context arrives, if eligible. An older
   story selected before the developer collapses Recently done keeps its
   actions. Clearing the selection removes them.
4. At phone width the named toolbar icons open the same review confirmation
   and Follow up dialog. The card has no duplicate whole-story controls and
   its session actions keep their session-specific destinations.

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
