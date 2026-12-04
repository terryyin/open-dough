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
- Enable it in Open Dough's CI. Releasing the shared support and enabling it
  in Doughnut and Pygardon is the
  [follow-on story](#publish-cucumber-scenario-proof-from-doughnut-and-pygardon),
  split from this one at its fourth slice.
- Scope limits: no per-case breakdown for non-Gherkin test files, and story
  CI comparisons and timing history in Intent stay at the file level.

#### Key examples

- A feature holds two scenarios; on the shown CI result one passed in 2.1 s
  and the other failed after 9.4 s. The file's Proof tab still shows the feature's 1 passed, 1 failed and 11.5 s,
  and lists each scenario by name with its own outcome and runtime, so the
  developer sees which one failed and which took longer.
- A feature has a Scenario Outline with three example rows, one of which
  failed. The outline is listed once with 2 passed, 1 failed and the rows'
  summed runtime.
- A CI run filters out a `@wip` scenario; in a proved feature it has no
  result and is listed as not reported by this CI result, never as passed.
- An older proof summary, or one whose fragment carries only file-level
  results, shows the feature's figures as today and says the scenario
  breakdown is unavailable for this result.

<a id="publish-cucumber-scenario-proof-from-doughnut-and-pygardon"></a>

### Publish Cucumber scenario proof from Doughnut and Pygardon

**Identity:** SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon","dependencies":[{"supplier":{"identity":"SEED-463#show-intent-proof-for-cucumber-scenarios","href":"seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#show-intent-proof-for-cucumber-scenarios"},"implementation":"The shared collector's opt-in --by-case breakdown, its CI proof summary guidance and Intent's Proof tab scenario list, integrated on main.","rationale":"This story's first slice releases the shared support from trunk and the clients install that release; nothing can be released or installed before the supplier's collector is on main, and no reconciliation or shared direction substitutes for the released code.","condition":"SEED-463#show-intent-proof-for-cucumber-scenarios is integrated on main with the --by-case collector and its guidance.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"planned","plan":"../slice-plans/975-publish-cucumber-scenario-proof-from-doughnut-and-pygardon/PLAN.md","assessment":"not-ready","reasons":["Split from SEED-463#show-intent-proof-for-cucumber-scenarios at its slice 4; the story and its plan await story refinement and plan realignment.","Slice 1 is a retrospective correction from plan 973 (Gherkin-only case breakdown in E2E proof) whose caller-given file selection is not yet designed or premise-checked.","Slice 2 is the wrap-up Intent Coverage correction (Proof tab scenario table through the Intent page), not yet refined."],"basis":{"document":"447747bb0950b931088dd29bdf502b15f31f92efcf7d93dff793ff3c2db955fb","plan":"e81cc193929a14a3c5e47cd46808e8c9da6ddfe707cfa9b800c693a8a23e09bd"}}
```

Split at its fourth slice from
[Show Intent proof for Cucumber scenarios](#show-intent-proof-for-cucumber-scenarios)
(SEED-463#show-intent-proof-for-cucumber-scenarios), which delivers the
opt-in `--by-case` collector, the Proof tab scenario list and Open Dough's
own E2E breakdown.

#### Goal

A developer reviewing a Doughnut or Pygardon Gherkin feature in Intent can
see each scenario's CI outcome and runtime, as Open Dough's own features
show them.

#### Scope

- First, correct Open Dough's own E2E proof (retrospective of plan 973):
  only its Gherkin files carry `cases`. CI run 47290587610 also broke down
  435 `.spec.ts` files Intent never lists, against the first story's scope
  limit, growing the summary by about 50 KB toward the 1 MiB read limit.
  The collector stays unaware of Gherkin, so the caller names the files to
  break down. The correction precedes the release so it ships with it.
- First too, correct the original story's proof: no maintained test opens a
  `.feature` file's Proof tab through the Intent page, so dropping the
  reading view's source text hides the scenario table unnoticed (wrap-up
  Intent Coverage on `50acd908c`, confirmed missing test path).
- Release the shared collector with `--by-case` and its guidance, and
  refresh Doughnut's and Pygardon's installations (the collector copy list
  now includes `ci-proof-cases.mjs` and `ci-proof-outcome-lines.mjs`).
- Doughnut and Pygardon name each Cucumber case `<uri>:<pickle line>` in
  their outcome conversions and pass `--by-case` for their Cucumber
  fragments only.
- The developer gave one go-ahead (2026-12-04) covering the release and the
  pushes to both client repositories.
- Scope limits: as the original story; Pygardon's
  `e2e_test/packaged/features` publishes no proof and stays out.

#### Key examples

- A Doughnut feature has a Scenario Outline with three example rows, one of
  which failed. The outline is listed once with 2 passed, 1 failed and the
  rows' summed runtime.
- Pygardon's CI runs Cucumber with `not @wip`; a `@wip` scenario in a proved
  feature has no result and is listed as not reported by this CI result,
  never as passed.
