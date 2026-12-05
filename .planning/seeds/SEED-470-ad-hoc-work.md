---
id: SEED-470
status: active
scope: one story
---

# SEED-470 — Cut the slowest Distribution test cases' time

<a id="ad-hoc-work"></a>

### Cut the slowest Distribution test cases' time

**Identity:** SEED-470#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/982-cut-slowest-distribution-case-time/PLAN.md"}
```

**Goal:** Make the slowest fifth of Distribution test cases much faster
without losing behavioral protection: replace full installed-command journeys
that only reach one decision rule with direct cases at that rule's module
contract, keep one or two real journeys per documented route, remove
overlapping cases, and remove dead production code with its tests.

**Scope:** the Node test families holding the slowest 20% of cases
(story wrap-up closure, workspace publication, refinement and Dough Land,
one-shot and recovery, CI and GitHub request, support supplier visits);
excludes managed delivery, evaluation shell checks, CI shards and skill
prose.
