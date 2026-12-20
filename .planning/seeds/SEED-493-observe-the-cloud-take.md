---
id: SEED-493
status: active
planted: 2026-12-20
scope: one story
---

# SEED-493 — Reliably observe the simulated cloud Take

<a id="observe-the-cloud-take"></a>

### Reliably observe the simulated cloud Take

**Identity:** SEED-493#observe-the-cloud-take
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planless"}
```

**Goal:** Repair the flaky execution-return proof blocking plan 1019. In the combined
cloud tests, a slow successful hosted Take must reach the published claim,
closure and same-thread return. A failed simulated runner must give actionable
evidence. Keep real Git publication, the existing assertions and default test
timeout. Limit changes to test support and its consumers.
