---
id: SEED-490
status: active
planted: 2026-12-20
planted_during: Dashboard cleanup after SEED-457
trigger_when: Retained Session details and attempts have scoped reads
scope: one story
---

# SEED-490 — Simplify machine Sessions after scoped reads

<a id="retire-the-bulk-sessions-read"></a>

### Retire the bulk Sessions read

**Identity:** SEED-490#retire-the-bulk-sessions-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1015-retire-the-bulk-sessions-read/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"1f01011764a79563e279dc7dfcd952f7c49ec7cfbcd7edcbf78e1465107fdbc3","plan":"338dedd15c946d27226de3a9cfd2601dd5a60d60062da3bddd05f3c508d55ee9"}}
```

**Goal:**

Developers monitoring the Dashboard over Tailscale can inspect a report or
follow a launch while the service prepares only the listings and requested
detail. Maintainers have one read contract to document and test.

**Scope:**

Remove the unused aggregate machine Sessions history answer, its generation,
obsolete wire data, proof dependencies and stale guidance. Preserve all stored
records, published history, notifications, scoped reads and report freshness.
Board resources, notes and terminal behavior stay intact.

**Key examples:**

- A machine retains many Done sessions and settled starts. An overview
  lists sessions and attempts needing attention without preparing a full
  history. Asking for the old aggregate is refused.
- Inspecting one Done session or following one accepted start returns that
  item. A changed receipt cannot restore stale text. A missing or unreadable
  item still has the corresponding scoped result.
