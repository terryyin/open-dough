---
id: SEED-463
status: active
planted: 2026-12-04
planted_during: Terry requested scenario-level Cucumber proof in Intent
trigger_when: selected from the product backlog
scope: Cucumber scenario outcomes and runtimes in Intent proof
---

# SEED-463 — Show Intent proof for Cucumber scenarios

<a id="show-intent-proof-for-cucumber-scenarios"></a>

### Show Intent proof for Cucumber scenarios

**Identity:** SEED-463#show-intent-proof-for-cucumber-scenarios

#### Goal

A developer reviewing a Gherkin feature in Intent can see the CI outcome and
recorded runtime for each scenario and tell which behavior passed, failed, or
took longer to run.

#### Scope

- Today Intent matches Cucumber proof at the `.feature` file level. Identify
  scenarios in the Gherkin source and match each to its own proof from the
  same revision. Keep the feature-level summary available when the report
  only carries file-level data.
- Cover both the Playwright BDD proof planned in
  `SEED-405#introduce-cucumber-to-e2e-test` and the Cucumber proof published by
  Doughnut and Pygardon. The Open Dough reporter mapping is recorded in
  `7158309bd:.planning/slice-plans/972-introduce-cucumber-to-e2e-test/PLAN.md`.
- Enable the feature in Open Dough, Doughnut, and Pygardon once shared
  scenario-level support has landed.

#### Key examples

- When two scenarios in the same feature have different outcomes and
  runtimes, each scenario shows its own result and duration. The developer
  can tell which scenario failed and which took longer.
- When an older proof summary contains only file-level results, Intent shows
  the feature result and leaves scenario outcomes and runtimes unavailable.
