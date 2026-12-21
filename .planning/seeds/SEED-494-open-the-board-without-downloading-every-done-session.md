---
id: SEED-494
status: active
planted: 2026-12-20
planted_during: SEED-491, measuring what the Dashboard transfers
trigger_when: selected from the product backlog
scope: one story
---

# SEED-494 — Open the Board without downloading every Done session

<a id="prove-review-scope-while-sessions-are-read"></a>

### Prove Review scope while a story's sessions are still read

**Identity:** SEED-494#prove-review-scope-while-sessions-are-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1022-prove-review-scope-while-sessions-are-read/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6973f4d2c683163f816ff9b3dc8a0b66288a06921a2ed14f72a2928effb38b36","plan":"cbe632f85ba714bc3628927df130c4fb365bf76302a6ac465cc7baeb8d246c33"}}
```

**Plan:** [1022 Prove Review scope while a story's sessions are still read](../slice-plans/1022-prove-review-scope-while-sessions-are-read/PLAN.md)

#### Goal

A maintainer of the Dashboard is warned by the Intent tests when Review scope
stops naming a session chosen before the story's sessions are read, so the
Board's promise that a view needing unread history says so stays protected.

#### Scope

Test-only: mounted Intent specs through the existing page objects and
supplies cover a session chosen by opening while the story's published
sessions are still read, and the disabled "Reading sessions…" entry while only
this machine's history is outstanding. No product change, unless the new
proof exposes a real defect.

#### Key examples

- A Done story's published sessions are still being read and its card shows
  a follow-up this machine retained → the developer chooses Open in Intent on
  that follow-up → closed Review scope reads exactly "Reading sessions…", not
  "Whole story"; once the sessions are read it reads the follow-up's title
  and the list has no reading entry.
- The story's published sessions are read and only this machine's history is
  outstanding → the developer opens Review scope → the list ends with a
  disabled "Reading sessions…" entry; once the history is read the entry is
  gone.
