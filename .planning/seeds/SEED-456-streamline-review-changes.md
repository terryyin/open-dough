---
id: SEED-456
status: active
planted: 2026-12-02
planted_during: Terry marked up the Dashboard Review changes page and requested two UI improvements
trigger_when: selected from the product backlog
scope: Review changes layout and scope selection
---

# SEED-456 — Streamline Review changes

<a id="align-review-toolbar-and-panel-rows"></a>

### Line up Back to Board and the Files row on every pointer

**Identity:** SEED-456#align-review-toolbar-and-panel-rows

**Goal:** Developers reviewing a story on Review changes see the layout
Give reviewers more room to inspect changes (SEED-456#streamline-review-changes,
`382ccfa49:.planning/seeds/SEED-456-streamline-review-changes.md`) promised on every device: on phones and tablets the file sidebar's Home row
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
