---
id: SEED-456
status: active
planted: 2026-12-02
planted_during: Terry marked up the Dashboard Review changes page and requested two UI improvements
trigger_when: selected from the product backlog
scope: Review changes layout and scope selection
---

# SEED-456 — Streamline Review changes

<a id="streamline-review-changes"></a>

### Give reviewers more room to inspect changes

**Identity:** SEED-456#streamline-review-changes
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/945-give-reviewers-more-room-to-inspect-changes/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"5cefd570573403c1227060589dae7c463f03370030bad040397ae026b47f1fba","plan":"1930d6b7795be1f4abff3f9dad0fed440d8a1251aff2b914e59d22cbe08977e5"}}
```

**Goal:** Developers reviewing a story on the Dashboard's Review changes page
see more of its changed files and diffs at a glance, with story actions and
navigation in one predictable place: the toolbar. This makes reviewing
delivered stories, the developer's main check on agent work, quicker.

**Scope:** On the Review changes page, for the whole project or a selected
story (story context, story actions, comparison and agent information apply
only to a selected story):

- **Story context.** Remove the “Selected story” label above the story's
  status and identifier, and the story title the Recent stories button repeats
  beside its name. Keep the page's main story title.
- **Review changes.** Hide the toolbar's Review changes button while the
  reviewer is on that page. It shows again where available once they leave,
  such as back on the Board.
- **Story actions.** Remove the Notes and Follow up buttons beside the story
  title. The toolbar's Notes and Follow up remain the story's actions.
- **Mark as reviewed.** The toolbar's Mark as reviewed keeps the red
  treatment the session block's Mark as reviewed has, and takes the same height,
  icon-above-label layout, and alignment as the other toolbar buttons. Reviewed
  matches the toolbar the same way.
- **Back to Board.** Move Back to Board to the left end of the toolbar.
- **Panel headers.** Match the height of the file sidebar's Home, Intent
  only, and Changes only row to the Purpose and Proof tab row, so their bottom
  edges align.
- **Comparison information.** Remove the comparison summary's name (such as
  “Published completion” or the chosen sessions) and its changed-file count
  from the review header. The Review changes Home summary shows the changed-file
  count for the current comparison.
- **Agent information.** Move the agent attribution, the comparison's reading
  or failure state with Retry, and the details eye onto the row with the gray
  story status and identifier, after them.

Scope limits: the Board keeps its toolbar arrangement and Recent stories
wording; only Mark as reviewed's size and alignment, which is the same
toolbar control there, follow. The whole-project review keeps its “Whole
project” wording and heading. Scope and comparison choices stay as they are;
[Choose review scope in one dropdown](#unify-review-scope-selection) owns them.

**Key examples:**

- A reviewer opens Review changes for Done story “Tidy the Board toolbar and
  its cues” → the toolbar reads Back to Board, Recent stories, Notes, Follow
  up, Mark as reviewed, then Start session at the right end; no Review changes
  button; Recent stories names no story; the header shows “Done
  SEED-455#tidy-the-board-toolbar”, the agent Koharu-chan and the details eye
  on one row, then the title with no Notes or Follow up beside it, then the
  scope and comparison choices; no “Published completion — 113 changed files”.
- On that page the reviewer selects Home → the Home summary states 113 changed
  files. Choosing a single session comparison changes the count to that
  comparison's.
- The reviewer presses Back to Board → the Board's toolbar shows Review
  changes again, which takes the keyboard as it does today.
- Mark as reviewed in the toolbar is red, as high as Notes, with its icon above
  its label; after marking, Reviewed sits the same way.
- The file sidebar's Home row and the Purpose/Proof tab row end at the same
  height on the page.

<a id="align-review-toolbar-and-panel-rows"></a>

### Line up Back to Board and the Files row on every pointer

**Identity:** SEED-456#align-review-toolbar-and-panel-rows

**Goal:** Developers reviewing a story on Review changes see the layout
[Give reviewers more room to inspect changes](#streamline-review-changes)
promised on every device: on phones and tablets the file sidebar's Home row
ends with the Purpose and Proof tab row, and Back to Board stands like the
toolbar buttons beside it, its icon above its label where labels show.

**Scope:** The Files row's alignment on coarse pointers; Back to Board's height,
top edge and icon-above-label layout in the Review changes toolbar, keeping its
narrow-page icon with tooltip and its return and keyboard behavior; and the
test cases that execution bundled. Excluded: the Board's toolbar arrangement,
whole-project wording, and the scope and comparison choices, which
[Choose review scope in one dropdown](#unify-review-scope-selection) owns.

**Plan:** [948 — Line up Back to Board and the Files row on every pointer](../slice-plans/948-align-review-toolbar-and-panel-rows/PLAN.md)

<a id="unify-review-scope-selection"></a>

### Choose review scope in one dropdown

**Identity:** SEED-456#unify-review-scope-selection

Developers can choose which changes to review through a single multi-select
dropdown. Consolidate the existing review scope and comparison choices,
including Whole story, Published completion where available, and applicable
sessions or runs. Put the Include merged changes setting in the same dropdown.
Remove the overlapping radio buttons and separate inclusion control.

- With one scope selected, the closed dropdown shows its name. With multiple
  scopes selected, it shows “Multiple selected.” Opening the dropdown shows
  which scopes are selected and lets the reviewer change them individually.
- Choosing Whole story, selecting a single comparison, or selecting multiple
  sessions shows the corresponding changes. When Include merged changes is
  available, toggling it in the dropdown updates the comparison.
