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

Before the toolbar work, Dashboard developers used the banner for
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
return complete the navigation change.
Removing manual Refresh can come last. If scope must shrink, discuss deferring
Refresh first, then the selected-completed-story action move. Retain working
review access at each stopping point.

## Shared design evidence

[ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
defines Board and review navigation and the Selected story shared across them.

[Approved interactive Dashboard toolbar mockup](SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
It shows the intended end state, with sample story and session data. As each
Slice Plan is written, link to this same file and carry only the relevant
behavior into that plan. Keep the file through individual story wrap-ups
while any of the eight outcomes remain to be implemented. In the final
wrap-up after the complete design has landed, remove the mockup and its spent
planning references. Git retains its history.

## Story decomposition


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

<a id="return-to-the-board-without-view-switches"></a>

### Return to the Board without view switches

**Identity:** SEED-416#return-to-the-board-without-view-switches
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-416#return-to-the-board-without-view-switches","dependencies":[{"supplier":{"identity":"SEED-416#review-the-current-scope-from-the-toolbar","href":"seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar"},"implementation":"required","rationale":"The current selectors are the fallback route to project review. Removing them before the shared action ships would strand that workflow.","condition":"The shared Review changes action is published and opens the selected story comparison or the existing project Intent and repository browser with no selected story.","state":"satisfied","resolution":{"revision":"5dfb0c278cb1648c5b9cb4fd96d038d1a7403aec","path":".planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar","summary":"The shared toolbar Review changes action is published. With a story selected it opens that story's comparison: a Taken story opens its first changed file, and a Backlog story with no landed run explains that no comparison is available. With nothing selected it opens the existing Project Intent file and view, the repository browser. Proof on the merged tree: dashboard/frontend-tests/review/review-changes-current-scope.spec.ts and dashboard/frontend-tests/review/review-changes-project-intent.spec.ts. Removing the Development and Intent selectors and Back to Board stays in this consumer's own scope.\nCondition satisfied: The shared Review changes action is published and opens the selected story comparison or the existing project Intent and repository browser with no selected story.\nAccepted integration: fd482766f44682ccb663afb22eea278956dcff1f on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/914-return-to-the-board-without-view-switches/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6aca82fd6d7481c9b7de97736ebba77c1178018c960cbcb3d9e39c3bfdb1c149","plan":"b5b6eae0228d992d14551246f84e2b41198cfc02740db18f468a35391d926329"}}
```

**Goal.** A Dashboard developer starts work on the Board, opens review at
the scope they are working on, and returns to that project and story context
with one action.

**Scope.**

- Use the Board as the ordinary Dashboard entry and remove the banner's
  Development and Intent selectors. Enter review through **Review changes**
  in Dashboard actions or the existing session-specific review entry.
  The toolbar opens the selected story's review, or Project Intent and its
  repository browser when no story is selected.
- Put a visible, keyboard-accessible **Back to Board** in the review header
  at wide and narrow widths. Return to the current project's Board with the
  current story selection, including a selection changed through Recent
  stories during review. With no selection, return to the whole Board.
  Return keyboard focus to **Review changes** in Dashboard actions. Preserve
  the comparison or status focus provided by the existing review entry.
- Preserve meaningful destinations: an existing `perspective=intent`
  bookmark opens that project's review, a retained CI follow-up link opens
  its named story and landing, and a story reference opens its named story on
  the Board. Browser Back and Forward continue to restore supported history
  destinations, including the roster and the return from System settings.
  A directly opened review also offers **Back to Board**.
- Retire selector-only navigation and proof. Keep Development and Product
  intent as domain concepts and retain the existing review content and session
  comparisons. Changes to review presentation beyond its return control and
  changes to Refresh belong outside this story.

**Key examples.**

1. A developer selects a Taken story on the Board and opens **Review changes**.
   The story comparison opens. **Back to Board** shows the same project with
   that story still selected. If the developer chose another story through
   Recent stories in review, the Board shows that current selection instead.
2. With no story selected, the toolbar opens Project Intent and its repository
   browser. On a phone the developer can use **Back to Board** to return to the
   project's Board with no story selected. A review opened from a Recently done
   session reads that session's changes and returns with the owning story
   selected.
3. A developer opens a saved `perspective=intent` address for a second project.
   That project's review opens, and **Back to Board** opens that project's Board
   even on a fresh visit. Browser Back returns to review and Forward returns to
   the Board. Existing story references and retained follow-up addresses still
   reach their distinct targets.

<a id="correct-the-board-return-focus-request-and-proof"></a>

### Correct the Board return's focus request and proof

**Identity:** SEED-416#correct-the-board-return-focus-request-and-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/921-correct-the-board-return-focus-request-and-proof/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"17e2b8ef0386940607fe9638bb1def99234a8e15327d9f69ea25e0b29f75d32f","plan":"f560856808a1e0bb32de00d06572f83ec8a80eb548170276fc01ce305ec9f93e"}}
```

**Goal.** A Dashboard developer who presses **Back to Board** while published
work cannot be read keeps the keyboard where they put it when a later automatic
check recovers. Maintainers read the Board return's browser proof without a
shared fake that knows one helper's window, and the phone-width review check
again observes the review below the banner.

**Scope.** Bounded retrospective correction of
[Return to the Board without view switches](#return-to-the-board-without-view-switches)
(commits `e2ee1a44..4c2de4e2`). Back to Board's request to focus **Review
changes** ends when the published read it waits for settles without published
work. Restore the GitHub ask counters local to the two CI comparison specs,
restore the 390px review placement and readability observation, and rename the
CI status round-trip helper. Every promise of that story and every expected
read count stay as they are.

**Plan:** [921 Correct the Board return's focus request and proof](../slice-plans/921-correct-the-board-return-focus-request-and-proof/PLAN.md)

<a id="rely-on-automatic-dashboard-refresh"></a>

### Rely on automatic Dashboard refresh

**Identity:** SEED-416#rely-on-automatic-dashboard-refresh
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/912-rely-on-automatic-dashboard-refresh/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"1726143460972ccac7aa013529be798d46f38195927c1d990cc7943a9f336f3c","plan":"3584856fb22d3afec7dafa74436d1e5924476058911df53e63ac881282e069e8"}}
```

**Goal.** A developer relies on the Dashboard's automatic checks to show
newly published work and reads when the project was last checked, without a
manual Refresh to press or wonder about. The project row loses a control that
duplicates what the page already does on its own.

**Scope.**

- The project row keeps the Near-future direction and its **Checked** time
  where they are, as the approved mockup shows, and no longer offers
  **Refresh**. The Checked time still moves forward when an automatic check
  confirms the shown revision, and a newly published revision still appears
  through the automatic check or revision stream.
- A failed automatic check keeps the shown snapshot, its Checked time and the
  read failure alert until a later automatic check recovers, as today.
- Remove the manual-only path: the button, its pending state, the Refresh
  bypass of a pending transient recovery wait, and the proof, page-object
  helpers and comments whose only subject is pressing Refresh. Fresh reads
  that other callers ask for, such as launch reconciliation and the story
  reference's retry, keep working, so a server path is removed only when its
  consumer check shows nothing else uses it. A guard that still protects an
  automatic or other fresh read keeps its proof through a remaining trigger.
- Out of scope: the Review comparison's Refresh and System settings Usage's
  Refresh, which refresh other things; moving the Checked time into the
  toolbar; any new pending indicator.

**Key examples.**

1. A Board shows revision A checked at 10:02. A later automatic check finds
   `main` still at A. The row shows a later Checked time and no Refresh
   button; keyboard focus passes from the direction to the next control.
2. Origin moves to B. The next automatic check or the revision stream
   publishes B with a later Checked time, without any manual action.
3. An automatic check fails while origin is unreachable. A and its Checked
   time stay beside the read failure alert; once origin answers again, a
   later check publishes B.
4. The Review comparison and System settings Usage still offer their own
   Refresh.
