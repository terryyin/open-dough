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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/975-publish-cucumber-scenario-proof-from-doughnut-and-pygardon/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f27f172be9f07a00ff6e7f216a1e819e6da4e4d5a0cb2cccdf578cf32f6aeab6","plan":"a99ebbb7de27fa0a9ea59425f50eab106f480a5080bb258f0eb94555f8c901ac"}}
```

Split at its fourth slice from
Show Intent proof for Cucumber scenarios
(SEED-463#show-intent-proof-for-cucumber-scenarios; recover its section with
`git show fa2eb8d8b:.planning/seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md`),
which delivered the
opt-in `--by-case` collector, the Proof tab scenario list and Open Dough's
own E2E breakdown.

#### Goal

When a developer opens a Doughnut or Pygardon Cucumber feature in Intent,
the Proof tab shows each scenario's CI outcome and runtime for the selected
run. One Open Dough story owns the release, both client integrations, and
verification against their published CI summaries.

#### Scope

- Open Dough already publishes case proof for its own E2E features. Correct
  its E2E summary so only the three Gherkin files carry case details. Every
  test file still contributes its file figures. Open Dough's CI chooses the
  file suffix and the shared collector applies it to repository paths.
- Protect the existing scenario table with a maintained check that opens a
  feature's Proof tab from the mounted Intent page. The check covers the path
  that passes the feature source into the proof view.
- Complete both Open Dough corrections before publishing the release. Use
  the normal tagged release and installation workflow for Open Dough,
  Doughnut and Pygardon. The executing story coordinates both client
  changes directly and uses each client's own delivery workflow.
- Doughnut's GitHub workflow and Pygardon's custom CI adapter publish
  `<uri>:<pickle line>` in their Cucumber outcome and timing labels. The
  Cucumber fragments opt into case detail. The other reports keep their
  existing file breakdowns. Pygardon's packaged features remain outside
  this proof feed.
- The developer gave the go-ahead on 2026-12-04 for the release and pushes
  to Doughnut and Pygardon.

#### Key examples

- An Open Dough E2E summary contains case details for all three reported
  `.feature` files. A `.spec.ts` file in the same report still shows its
  totals and runtime.
- Opening the Proof tab for a feature with two reported scenarios shows
  both names and their figures through the Intent page.
- A Doughnut Scenario Outline with three reported example rows, one
  failed, appears once with 2 passed, 1 failed, and their summed runtime.
- In a Pygardon feature with reported scenarios, a scenario excluded by
  the Cucumber CI profile appears as “Not reported by this CI result.”
  Use a tagged fixture for `@wip` and an existing CI-filtered scenario
  for the live check.
