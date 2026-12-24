---
id: SEED-501
status: active
planted: 2026-12-25
planted_during: Wrap-up of SEED-360#view-cursor-task-token-usage deferred promises
trigger_when: selected from the product backlog
scope: story
---

# SEED-501 — Carry the GraphBuild usage limits left deferred

<a id="carry-graphbuild-usage-limits-left-deferred"></a>

### Carry the GraphBuild usage limits left deferred

**Identity:** SEED-501#carry-graphbuild-usage-limits-left-deferred
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

Terry, as the developer running Open Dough's dashboard, can later extend
GraphBuild Usage beyond finished local dashboard launches. Held together
until refinement chooses a first cut: Cursor Admin API joins, CSV exports,
enterprise OpenTelemetry, billing reconciliation, weekly-pool accounting,
live in-progress usage, recovering usage for historical Cursor CLI sessions
that left transcripts and no GraphBuild usage record, and a per-category
token breakdown in task detail.

Grok Build cloud launches and their usage contract stay with
[Carry the Grok Build cloud behaviors the first launch left deferred](SEED-339-dashboard-cloud-agent-launches.md#carry-the-deferred-grok-build-cloud-behaviors).

These came from
`14dcc3ad30b333ad8530ccc858037941094a1004:.planning/seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage`.
