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

<a id="keep-one-browser-test-group-roster"></a>

### Keep one browser test group roster and group-named helpers

**Identity:** SEED-334#keep-one-browser-test-group-roster
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/617-keep-one-browser-test-group-roster/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e5036fa0086c5bbeeae7c53a2accc66cbbef2947b61604440363d221294bff5d","plan":"190f47b8722b36b0b7aa6a07b73ed08034505e90dd8a793ed885b8ec2ec8b555"}}
```

#### Goal

A maintainer who adds, removes or reads the browser test groups delivered by
SEED-334#run-and-observe-product-wide-end-to-end-tests (recoverable at
`125c45649fa587c78ed7445deff35db87604489d`) changes the group set in one
place, finds helpers named for the groups they run, and has each CI producer
workflow's setup guard evaluated on its own.

#### Scope

Bounded retrospective correction of that execution's residue as it stands
after the Dashboard Integrated UI Test retirement and
[`SEED-413`](SEED-413-renovate-dashboard-unit-tests.md) moved Dashboard
Frontend Test and Dashboard Backend Test onto Vitest, leaving `e2e/` as the
sole Playwright group. `browserTestGroups.mjs` is already the roster; the
remaining hard-coded group lists read it, product-wide helpers and their live
references lose dashboard names, and the workflow setup guard runs per
workflow file. Behavior-preserving: selections, settings, outputs, shards, CI
inputs and proof entries stay as they are. Historical records, findings and
frozen evaluation fixtures keep their recorded names. The per-group test
READMEs already carry current placement guidance and stay as they are.

**Plan:** [Keep one browser test group roster](../slice-plans/617-keep-one-browser-test-group-roster/PLAN.md)

