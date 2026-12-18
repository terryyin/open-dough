---
id: SEED-486
status: active
planted: 2026-12-18
planted_during: Request to remove the name Cursor from Open Dough and use GraphBuild
trigger_when: selected from the product backlog
scope: one story
---

# SEED-486 — Rename Cursor to GraphBuild

<a id="rename-cursor-to-graphbuild"></a>

### Rename Cursor to GraphBuild

**Identity:** SEED-486#rename-cursor-to-graphbuild
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer using Open Dough no longer finds the name Cursor anywhere in the
system. The host, its sessions, the words sent to an agent, the expectations
that check those words, and the system's own names for them say GraphBuild.

#### Acceptance examples

- Opening the host called Cursor today shows GraphBuild on the dashboard, in
  the session name, and in the instruction that session receives. None of
  those say Cursor.
- An expectation that checks a communicated name requires GraphBuild, the name
  the product sends. It does not still require Cursor.
