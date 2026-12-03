---
id: SEED-459
status: active
planted: 2026-12-03
planted_during: Terry's annotated review of the Dashboard Board
trigger_when: selected from the product backlog
scope: Dashboard actions and Board story and session cards
---

# SEED-459 — Simplify Dashboard story and session cards

<a id="simplify-dashboard-story-and-session-cards"></a>

### Simplify Dashboard story and session cards

**Identity:** SEED-459#simplify-dashboard-story-and-session-cards
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/955-simplify-dashboard-story-and-session-cards/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"dc97852986df2d62777a2fbfeb24be755dd41b792581342a37ff860515d42538","plan":"937bf98d74e13a4db220cb0128d4a8b65aef03654ffd42e3432b651a5baf1692"}}
```

#### Goal

A developer using the Dashboard Board starts or resumes a story's work from
one toolbar position, sees from the card border which stories are being
refined or executed, and reads who did each completed session on one
consistent session card. The Board carries fewer controls and disclosures
that repeat what the toolbar, the border, or the terminal already say.

#### Scope

Required behavior:

- **Toolbar order.** After the leading navigation, the toolbar reads Start
  refinement, Start execution (or the single Open terminal that replaces
  them), a separator, then Review changes and Notes, in that order. Review
  changes keeps its current availability; Follow up, review state, and Start
  session follow.
- **One ongoing session per story.** Admission keeps refusing a start for a
  story that already has an ongoing session or an unsettled start on this
  machine, including two overlapping requests; the story proves this rule for
  refinement and execution starts rather than adding a second one. While the
  selected Backlog or Taken story has an ongoing session, the toolbar hides
  its Start refinement and Start execution and shows one Open terminal in
  their position for that session. When the session closes, the story's
  eligible starts return.
- **Slimmer ongoing sessions on Backlog and Taken cards.** The ongoing
  session's entry drops its inline Open terminal, its Session details
  disclosure (with the resume command), its standalone Working label, and the
  card's "This story has an open session…" message. It keeps whatever still
  needs the developer: non-working state labels (needs input, ready, halted,
  unsettled), unread reports, launch notices and failures, Read final report,
  and its More session actions (Stop, Mark done, Delete record). The story
  header keeps its progress and status.
- **Live work on the card border.** While a story's ongoing session reads
  working, its card border moves slowly, in one color for refinement and
  another for execution. The selected card stays visibly selected. The
  animation stops as soon as the session no longer reads working; reduced
  motion shows the color without movement.
- **One completed session card.** Completed sessions in Recently done and in
  the Done history of Backlog and Taken cards render through one component
  with the same presentation and every action applicable to that session
  (Read final report, Follow up, review state, Review session changes). The
  component owns its rendering and interaction, so both surfaces cannot
  drift. Published sessions from other machines use the same card with the
  facts their record carries.
- **Attribution on the session, not the story.** A Recently done story card
  no longer shows one agent, developer, and AI tool for the whole story. Each
  completed session card shows its own agent, human developer, and AI tool
  when recorded, labels its workflow as Execution, Refinement, or Ad hoc, and
  has no Session details disclosure.
- **Cleanup.** Remove the replaced UI code, styles, client requests, and
  response fields used only by the removed details and inline controls, and
  API endpoints and backend code left without consumers. Keep the data and
  operations still used for terminal access, visible attribution, reports,
  and review.

Scope limits:

- No change to the Sessions sidebar or the Side panel's own controls; the
  terminal panel keeps its Mark done.
- No new session facts; a session whose attribution or workflow was never
  recorded shows what is recorded and nothing in place of the rest.

Boundary assumptions:

- Follow [ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
  The border reads live session evidence (the same reading that labels a
  session working). Each completed session's identity, attribution, and
  review comparison stay associated with its story.

#### Key examples

1. **Toolbar with no ongoing session.** A Backlog story is selected and has no
   ongoing session → the toolbar reads Start refinement, Start execution,
   separator, Review changes, Notes.
2. **Ongoing refinement.** The same story's refinement session is working →
   the toolbar shows Open terminal where the starts were, opening that
   session's terminal; the card border moves in the refinement color; the
   card shows no Working label, Open terminal, Session details, or open-session
   message.
3. **Session waits for input.** The refinement session stops and waits for
   input → the border stops moving and the session entry shows its
   needs-input state; Open terminal stays in the toolbar.
4. **Session closes.** The developer marks the session done → Start
   refinement and Start execution return (subject to their usual eligibility)
   and the session moves to the card's Done history.
5. **Overlapping starts.** Two start requests for the same story arrive
   together → one is admitted and the other is refused with nothing started.
6. **Ongoing execution on a selected Taken card.** A Taken story's execution
   is working and the card is selected → the border moves in the execution
   color and the selection cue stays visible.
7. **Mixed attribution in Recently done.** A done story was refined by
   Mihiro-chan with Claude Code and executed by another agent with Codex → the
   story card names no agent or AI tool; its Refinement session card shows
   Mihiro-chan, the developer, and Claude Code; its Execution session card
   shows the other agent, the developer, and Codex.
8. **Same card in both places.** A Taken story has a done refinement session
   in its Done history, and a done story in Recently done has a done execution
   session → both render with the same session card, workflow label, and
   attribution layout, each with its applicable actions.

<a id="correct-live-work-color-and-session-entry-modes"></a>

### Correct live-work color and session entry modes

**Identity:** SEED-459#correct-live-work-color-and-session-entry-modes

#### Goal

A developer scanning the Board tells a card running ad hoc work from a
selected card, and maintainers change ongoing and completed session entries
without coordinated edits across loose flags or proof that only repeats
what another layer already proves.

#### Scope

- A working ad hoc session's card border uses its own color, not the
  selection accent.
- The session entry takes one typed placement (ongoing on its story card, or
  completed) instead of independent flags; unused credit-reading state goes.
- Test support keeps only page objects and MakeMe builders: the done-name
  host polls and their reader go where backend specs prove the rename, and
  tests that only assert removed controls are absent go.

Plan: [Correct live-work color and session entry modes](../slice-plans/962-correct-live-work-color-and-session-entry-modes/PLAN.md)
