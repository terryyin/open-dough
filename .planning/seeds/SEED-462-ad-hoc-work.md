---
id: SEED-462
status: active
scope: one story
---

# SEED-462 — I use the test optimization skill to opt…

<a id="ad-hoc-work"></a>

### I use the test optimization skill to opt…

**Identity:** SEED-462#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/969-speed-up-dashboard-backend-tests/PLAN.md"}
```

**Goal:** Carry out the work requested in this session.

**Scope.** Rank individual Dashboard Backend Test cases from the retained CI
run. Target the slowest fifth and bring most of that cohort below 100 ms per
case by removing shared costs. Keep coverage of each distinct behavior and
representative real integrations. Remove duplicate proof and production code
confirmed to have no consumer.

**Closure decision.** After reviewing the measured gains and remaining gap,
the developer asked to move the Playwright runner checks to E2E CI, land,
and finish this work. Close after that separation is verified. Keep the
100 ms majority as the original benchmark and report its measured shortfall.
