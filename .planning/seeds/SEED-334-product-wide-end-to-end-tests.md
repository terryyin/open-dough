---
id: SEED-334
status: active
planted: 2026-11-13
trigger_when: selected from the product backlog
scope: story
---

# SEED-334 — Product-wide end-to-end tests

<a id="prove-working-tree-origins-hold-no-release"></a>

### Prove working-tree preparation origins hold no released installation

**Identity:** SEED-334#prove-working-tree-origins-hold-no-release
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/894-prove-working-tree-origins-hold-no-release/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"56491d5743107432fe63c6f31addc56f20972774da86ce9f24670e9a9e42663f","plan":"8e86668ffcbc89c4fed205936858f81967d3b53ef9c120e5f498af2e9f256ab1"}}
```
**Plan:** [894](../slice-plans/894-prove-working-tree-origins-hold-no-release/PLAN.md)

#### Goal

A maintainer changing how tests share prepared origins gets a failing test if a
working-tree preparation would use a tagged release. This keeps working-tree
journeys exercising the skills from the current run.

#### Scope

Add one maintained check at the shared, run-wide Codex queued origin. Observe
the installed preparation skill and the absence of the release version in the
project a working-tree request receives. The tagged journey already checks
its own release provenance. Changes to fixture design and coverage of the
per-process cache are outside this story's scope.

#### Key examples

- With working-tree and pinned-release Codex queued origins registered in
  one test run, request the working-tree origin. Its installed preparation
  skill matches the current source and it has no `dough-update/VERSION`.
- If the two registrations collide because the release tag is omitted from
  the run-wide key, the same request receives the released installation and
  the maintained check fails on its release version.
