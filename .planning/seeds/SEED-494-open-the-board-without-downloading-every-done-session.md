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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1022-prove-review-scope-while-sessions-are-read/PLAN.md","assessment":"not-ready","reasons":["Decisive premise unobserved: no mounted Intent journey has yet been seen opening a session (card or bookmark) whose key Review scope does not list while only the story's published listing is held; observe it in the form slice 1 uses (or extend mountDoneStory with a held publishedListing) before execution."],"basis":{"document":"da523ec3d4822e979b67df4d14a3d06d6be29dbb899294a13153f606d8c81114","plan":"4eca55445a64f1ee0613f5bebda4c3852fbbbe3d8ea8fb7f9371d9789d228ed9"}}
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
