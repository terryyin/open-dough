---
id: SEED-463
status: active
planted: 2026-12-04
planted_during: Terry requested scenario-level Cucumber proof in Intent
trigger_when: selected from the product backlog
scope: Cucumber scenario outcomes and runtimes in Intent proof
---

# SEED-463 — Show Intent proof for Cucumber scenarios

<a id="publish-cucumber-scenario-proof-from-doughnut-and-pygardon"></a>

### Publish Cucumber scenario proof from Doughnut and Pygardon

**Identity:** SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-463#publish-cucumber-scenario-proof-from-doughnut-and-pygardon","dependencies":[{"supplier":{"identity":"SEED-463#show-intent-proof-for-cucumber-scenarios","href":"seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#show-intent-proof-for-cucumber-scenarios"},"implementation":"The shared collector's opt-in --by-case breakdown, its CI proof summary guidance and Intent's Proof tab scenario list, integrated on main.","rationale":"This story's first slice releases the shared support from trunk and the clients install that release; nothing can be released or installed before the supplier's collector is on main, and no reconciliation or shared direction substitutes for the released code.","condition":"SEED-463#show-intent-proof-for-cucumber-scenarios is integrated on main with the --by-case collector and its guidance.","state":"satisfied","resolution":{"revision":"fa2eb8d8b87c2f3f38403bdfadf43145b398e962","path":".planning/seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#show-intent-proof-for-cucumber-scenarios","summary":"Integrated on main at 070554d1a: Distribution/src/skills/dough-test-optimization/scripts/ci-proof-summary.mjs accepts fragment --by-case (ci-proof-cases.mjs, ci-proof-outcome-lines.mjs), references/ci-proof-summary.md documents it, and Intent's Proof tab lists scenarios; plan 973 completed with all four slices done and CI run 47295004720 green on its final branch revision.\nCondition satisfied: SEED-463#show-intent-proof-for-cucumber-scenarios is integrated on main with the --by-case collector and its guidance.\nAccepted integration: 070554d1abbafa6000f1eb626bdaa155f0ff842d on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"planned","plan":"../slice-plans/975-publish-cucumber-scenario-proof-from-doughnut-and-pygardon/PLAN.md","assessment":"not-ready","reasons":["Split from SEED-463#show-intent-proof-for-cucumber-scenarios at its slice 4; the story and its plan await story refinement and plan realignment.","Slice 1 is a retrospective correction from plan 973 (Gherkin-only case breakdown in E2E proof) whose caller-given file selection is not yet designed or premise-checked.","Slice 2 is the wrap-up Intent Coverage correction (Proof tab scenario table through the Intent page), not yet refined."],"basis":{"document":"447747bb0950b931088dd29bdf502b15f31f92efcf7d93dff793ff3c2db955fb","plan":"e81cc193929a14a3c5e47cd46808e8c9da6ddfe707cfa9b800c693a8a23e09bd"}}
```

Split at its fourth slice from
Show Intent proof for Cucumber scenarios
(SEED-463#show-intent-proof-for-cucumber-scenarios; recover its section with
`git show fa2eb8d8b:.planning/seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md`),
which delivered the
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
