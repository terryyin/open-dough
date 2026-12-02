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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/944-tidy-the-board-toolbar-and-its-cues/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"10594f5e1aedeb112007e523316d48b7a709891106365243e3c2c6b0a1601b88","plan":"109e71ab80c9fa2340f66bd221573dda8be9199d4a30602b3ecbe67be5a4e505"}}
```

#### Goal

A developer using the Dashboard Board, often on a phone, reads and operates
the selected story without redundant chrome: fewer buttons in the toolbar,
actions grouped by kind, and every status shown once, in the place it
belongs. This story delivers the tidied Board header, toolbar and selected
story card; it does not redesign other Dashboard views.

#### Scope

- **Remove the preparation help and the checked time.** The Board header
  loses the question mark button (`PreparationLegend`) and its legend dialog,
  with their styles and tests, and the “Checked <time>” line
  (`ProjectActions` rendering `CheckedAt` from published work's
  `confirmedAt`). `confirmedAt` is not served by an independent endpoint: it
  rides on the authenticated read and the revision-check answer. Drop it from
  those answers and the frontend snapshot wherever no remaining frontend
  consumer needs it; `refAskedAt` keeps feeding the revision check. The
  server's own board confirmation record stays, since Review changes' sync
  failure reports its `lastSyncedAt`. System settings Usage keeps its own
  checked time.
- **Regroup the toolbar.** Start session is the only button on the right.
  Every other button is left-justified, with a visual separator between
  navigation (Recent stories, Review changes) and the selected story's actions
  (Starts, terminal, Notes, Follow up, review state). With no selected story
  actions, no separator shows.
- **Move Inspect story into the story card.** The toolbar has no Inspect story
  button. The selected Backlog or Taken story's card offers an inspect
  expand/collapse toggle, as its Done disclosure does, opening and closing the
  same inline detail the toolbar button did.
- **Remove captions under toolbar buttons.** Each Start's note no longer shows
  under the button or in its tooltip:
  - “Not assessed as ready” under Start execution — the card's readiness badge
    already says it; removed.
  - “Being prepared” under Start refinement — the card's Preparing fact
    already says it; removed.
  - “Started here, no session yet” under a kept Start — the card says nothing
    equivalent, so the card's launch facts say it instead, in the same words.
  The Start dialog keeps its sentence about the story's state (for example
  “This story is not assessed as ready.”), since the dialog is where the
  developer decides. Start keeps its current availability: a not-ready story's
  Start execution stays offered.
- Keep the Dashboard's wording consistent across views when moving the kept
  Start message.

#### Key examples

- The Board header shows no question mark and no “Checked …” time, and the
  legend dialog cannot be reached anywhere.
- With a backlog story selected, the toolbar reads, left to right: Recent
  stories, Review changes, separator, the story's actions; Start session alone
  sits at the right edge.
- The toolbar has no Inspect story button; the selected card's inspect toggle
  expands and collapses the same inspection content.
- A not-ready story's Start execution shows no caption below it; the card
  still shows Not ready.
- A story started here whose session has not appeared yet: its Start shows no
  caption, and its card says “Started here, no session yet”.

<a id="prove-notes-phone-note"></a>

### Prove Notes' note on a phone without hover

A developer on a phone, where nothing hovers, still reads why a selected
story's Notes waits ("1 note waiting", "The notes could not be read.") beneath
its Notes button in Dashboard actions, and a maintained check keeps that so.

Context: tidying the Board toolbar retired the Start's note, which was the
only use proving the shared noted Dashboard action without hover
(`selected-story-starts.spec.ts`, “without hover, a phone row Start keeps its
icon form and shows only its note beneath it”, before `5afc577a0`). Notes
still uses that form (`StoryNotesControl.tsx` → `DashboardAction.tsx`), and its
no-hover rules still sit in the launch stylesheet `agent-launch.css` rather
than `dashboard-actions.css`.

Key examples:

- On a 375 px page without hover, a selected Backlog story with one waiting
  note shows Notes as its icon with “1 note waiting” beneath it, wholly in
  view, and the button is described by that note.
- With hover, the same note appears only in Notes' tooltip.
