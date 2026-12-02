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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/944-prove-notes-phone-note/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"83f3d9ce74796bd0fef055456528a0f11de39129facacf030f8e10cf70d880ff","plan":"0945d8136c6ee777ad10f17f729c408d68d649722fad845533d6ee1c8431ab8e"}}
```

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

Scope:

- A maintained Dashboard frontend check proves the selected story's row Notes
  on a 375 px page without hover: its icon form, its note shown beneath it and
  wholly in view, and the button described by that note. That check sits with
  the other row Notes checks (`selected-story-inspection.spec.ts`).
- The noted Dashboard action's no-hover rules move from `agent-launch.css` to
  `dashboard-actions.css`, which the action row already imports, with the
  stylesheet comments that point at them. The launch stylesheet keeps only its
  own card reasons.
- Notes' unreadable note ("The notes could not be read.") takes the same path
  as its waiting note; the check proves the waiting note only.
- Scope limit: no change to what Notes says, when it shows a note, or how wide
  pages show it (always beneath the button, from 48 rem up).

Key examples:

- On a 375 px page without hover, a selected story with one waiting note
  shows Notes as its icon with “1 note waiting” beneath it, wholly in view,
  and the button is described by that note.
- On the same 375 px page with hover, the note is not shown until Notes'
  tooltip opens; the button is still described by it.
