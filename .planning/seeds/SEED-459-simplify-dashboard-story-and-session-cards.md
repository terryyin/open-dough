---
id: SEED-459
status: active
planted: 2026-12-03
planted_during: Terry's annotated review of the Dashboard Board
trigger_when: selected from the product backlog
scope: Dashboard actions and Board story and session cards
---

# SEED-459 — Simplify Dashboard story and session cards

<a id="correct-live-work-color-and-session-entry-modes"></a>

### Correct live-work color and session entry modes

**Identity:** SEED-459#correct-live-work-color-and-session-entry-modes
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/962-correct-live-work-color-and-session-entry-modes/PLAN.md"}
```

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
