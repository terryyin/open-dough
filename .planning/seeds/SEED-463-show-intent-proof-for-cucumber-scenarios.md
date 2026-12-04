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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/973-show-intent-proof-for-cucumber-scenarios/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"87c12c3b947a7a9b97034a012dee9e40d95e89d9b589e7dceea755f889990f4c","plan":"c888dd57376afc402532ae46036ffedc59437010f9f551b66eff1056ab95464c"}}
```

#### Goal

A developer reviewing a Gherkin feature in Intent can see the CI outcome and
recorded runtime for each scenario and tell which behavior passed, failed, or
took longer to run.

#### Scope

- Today the CI proof summary and Intent stop at the file: a `.feature` file's
  Proof tab shows its summed case counts and runtime, so two scenarios in one
  feature cannot be told apart. Carry each scenario's outcome and runtime
  from the runner's report into the CI proof summary, below its feature
  file's figures, and show them in that file's Proof tab for the shown CI
  result. A scenario is identified by its feature path and the line of its
  `Scenario` / `Scenario Outline` keyword at the proof's revision.
- A Scenario Outline is one scenario: its example rows' outcomes count toward
  it and their runtimes sum, as the file figures already do.
- The shared CI proof collector
  (`Distribution/src/skills/dough-test-optimization/scripts/ci-proof-*.mjs`)
  and its [CI proof summary](../../Distribution/src/skills/dough-test-optimization/references/ci-proof-summary.md)
  guidance carry the scenario breakdown as an opt-in for the reports that
  name scenarios, so file-only fragments, older summaries and older
  collector copies keep working unchanged.
- Cover both report shapes in use: Open Dough's own E2E features run through
  playwright-bdd, whose proof record already names each scenario's feature
  file and line, and Cucumber messages (NDJSON) that Doughnut and Pygardon
  convert into outcome lines today.
- Enable it in Open Dough's CI, then, once the shared support is released,
  in Doughnut and Pygardon: refresh their collector copies and have their
  Cucumber conversions name each scenario.
- Scope limits: no per-case breakdown for non-Gherkin test files, and story
  CI comparisons and timing history in Intent stay at the file level.

#### Key examples

- A feature holds two scenarios; on the shown CI result one passed in 2.1 s
  and the other failed after 9.4 s. The file's Proof tab still shows the feature's 1 passed, 1 failed and 11.5 s,
  and lists each scenario by name with its own outcome and runtime, so the
  developer sees which one failed and which took longer.
- A Doughnut feature has a Scenario Outline with three example rows, one of
  which failed. The outline is listed once with 2 passed, 1 failed and the
  rows' summed runtime.
- Pygardon's CI runs Cucumber with `not @wip`; a `@wip` scenario in a proved
  feature has no result and is listed as not reported by this CI result,
  never as passed.
- An older proof summary, or one whose fragment carries only file-level
  results, shows the feature's figures as today and says the scenario
  breakdown is unavailable for this result.
