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

Developers reviewing a story can see more of its changed files and diffs at a
glance, with story actions and navigation in one predictable place.

- **1. Story context.** Remove the “Selected story” label and the repeated
  current story title beneath the Recent stories button. Keep the page's main
  story title.
- **2. Review changes.** Hide the toolbar's Review changes button while the
  reviewer is on that page. Show it again where available when they leave.
- **3. Story actions.** Remove the Notes and Follow up buttons beside the
  story title. The toolbar provides both actions.
- **4. Mark as reviewed.** Carry over the session block's visual treatment
  for Mark as reviewed and size and align it like the other toolbar buttons.
- **5. Back to Board.** Move Back to Board to the left end of the toolbar.
- **7. Panel headers.** Match the height of the file sidebar's Home, Intent
  only, and Changes only row to the Purpose and Proof tab row so their bottom
  edges align.
- **8. Comparison information.** Remove the repeated comparison label (such
  as “Published completion”) and the changed-file count from the review
  header. Show the count for the current comparison on the Review changes
  Home summary.
- **9. Agent information.** Move the agent attribution and its details
  control onto the same row, after the gray story status and identifier.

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
