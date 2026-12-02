---
id: SEED-455
status: active
planted: 2026-12-02
planted_during: Terry marked up a phone screenshot of the Open Dough Board toolbar and requested UI/UX improvements
trigger_when: Dashboard Board toolbar, story card, or project header changes
scope: one Dashboard UI/UX story
---

# SEED-455 — Tidy the Board toolbar

<a id="tidy-the-board-toolbar"></a>

### Tidy the Board toolbar and its cues

**Identity:** SEED-455#tidy-the-board-toolbar

#### Purpose

A developer using the Dashboard Board, often on a phone, reads and operates the
selected story without redundant chrome: fewer buttons in the toolbar, actions
grouped by kind, and every status shown once in the place it belongs.

#### Requested changes

1. **Remove the preparation help and the checked time.** Remove the question
   mark button (`PreparationLegend`, the preparation badge legend dialog) and
   the dialog itself entirely, with its styles and tests. Remove the
   “Checked <time>” display beside it (`ProjectActions` rendering
   `CheckedAt` from published work `confirmedAt`). Where no frontend consumer
   remains, remove the information from the API too; if it is served by an
   independent endpoint, remove that endpoint. `confirmedAt` also feeds
   revision-check reads (`revisionCheckRead.ts`), so judge removal against
   every remaining consumer. System settings Usage keeps its own checked time.
2. **Regroup the toolbar.** Start session is the only button on the right.
   Every other button is left-justified. A visual separator divides
   navigation (Recent stories, Review changes) from the selected story's
   actions (Start execution, Start refinement, Notes, …).
3. **Move Inspect story into the story card.** Remove Inspect story from the
   toolbar. The selected story card offers it as an expand/collapse toggle,
   like its Done disclosure.
4. **Remove redundant cues under toolbar buttons.** “Not assessed as ready”
   under Start execution repeats the card's Not ready badge and the disabled
   button; remove it. Evaluate every other message shown below toolbar buttons
   the same way: remove it if the card or button state already says it;
   otherwise move it somewhere else that fits, not under the button.

#### Key examples

- The Board header shows no question mark and no “Checked …” time, and the
  legend dialog cannot be reached anywhere.
- With a backlog story selected, the toolbar reads, left to right: Recent
  stories, Review changes, separator, the story's actions; Start session alone
  sits at the right edge.
- The toolbar has no Inspect story button; the selected card's Inspect toggle
  expands and collapses the same inspection content.
- A not-ready story's Start execution button is disabled with no caption below
  it; the card still shows Not ready.

Keep the Dashboard's wording consistent across views when moving any retained
message.
