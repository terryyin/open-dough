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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/962-correct-live-work-color-and-session-entry-modes/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"377d9a2c2f84ea8a5bdae6c848d945d0d7ab684eadfb23e208cb8982ab5cc44a","plan":"ce3085ce094ef9df2189d5db8b67a60986c462c8287fce4dc882a22aafdf31aa"}}
```

#### Goal

A developer scanning the Board tells a card running ad hoc work from a
selected card. Maintainers can change ongoing and completed session entries
through a typed placement and rely on focused proof of each behavior.

#### Scope

- Give working ad hoc sessions a distinct border color in light and dark
  themes. Preserve the selection cue and reduced-motion behavior.
- Give retained session entries one typed placement for ongoing or completed
  use. Remove the unused reading state from completed-session credit.
- Retire duplicate native rename checks and their fake-host reader.
  Remove checks that only look for controls retired from Board entries.
  Keep the remaining journey and attribution observations.
- Make the Codex effort journey follow its accepted launch to settlement
  before checking saved first-input and native request evidence.

Plan: [Correct live-work color and session entry modes](../slice-plans/962-correct-live-work-color-and-session-entry-modes/PLAN.md)
