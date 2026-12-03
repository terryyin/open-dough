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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/894-prove-working-tree-origins-hold-no-release/PLAN.md"}
```
**Plan:** [894](../slice-plans/894-prove-working-tree-origins-hold-no-release/PLAN.md)

#### Goal

A maintainer changing the shared prepared-origin seam learns from the
maintained tests when a working-tree preparation journey would start from the
tagged released installation, so the working-tree journeys keep proving this
run's skills.

#### Scope

Add one maintained observation that a working-tree prepared origin carries the
working-tree installation and no released one. Product behavior, the tagged
journey and the seam's design stay as they are.

<a id="speed-up-the-proof-record-entry-cases"></a>

### Speed up the proof-record entry cases

**Identity:** SEED-334#speed-up-the-proof-record-entry-cases
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planless"}
```

**Goal:** Developers running the backend group wait about one second, not
several, for `dashboard/backend-tests/intent/proof-record-entry.spec.ts`,
with the same promises proved: E2E Test's proof record opts in through its
config from npm and from a direct config elsewhere, records its own
invocation, and a nested proof run inherits no browser test group's split,
proof record or times.

**Scope:** That spec only. Combine the inheritance case that
SEED-334#keep-one-browser-test-group-roster added with the two nested-run
cases, and make the nested runs cheaper where their promises allow.

**Baseline:** Measured locally on 3 Dec 2026 under load 5–13: the npm case
took 14.8 s cold and about 3.4 s warm, the direct-config case about 3.4 s,
the inheritance case 26 ms; the file took 22 s cold.
