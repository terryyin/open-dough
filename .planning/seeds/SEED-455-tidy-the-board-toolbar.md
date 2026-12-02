---
id: SEED-455
status: active
planted: 2026-12-02
planted_during: Terry marked up a phone screenshot of the Open Dough Board toolbar and requested UI/UX improvements
trigger_when: Dashboard Board toolbar, story card, or project header changes
scope: one Dashboard UI/UX proof story
---

# SEED-455 — Tidy the Board toolbar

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
