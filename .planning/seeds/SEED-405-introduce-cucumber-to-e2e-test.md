---
id: SEED-405
status: active
planted: 2026-11-18
trigger_when: selected from the backlog
scope: one story
---

# SEED-405 — Introduce Cucumber to E2E Test

<a id="introduce-cucumber-to-e2e-test"></a>

### Introduce Cucumber to E2E Test

**Identity:** SEED-405#introduce-cucumber-to-e2e-test
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/972-introduce-cucumber-to-e2e-test/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"9572c7caf4354d68216abfc592763fdcbbcc448790c58dd268e4c1b3f6938ed8","plan":"604d16f1f552efa1b5187142028d87c5555883a1822e59ddf70ed57d08138d5c"}}
```

#### Goal

A developer reviewing a representative Open Dough workflow can read its expected
behavior in a Gherkin feature, browse that feature in Intent as E2E Test
intent, and see whether it passed in the normal local and CI runs of
[E2E Test](../../e2e/README.md) and in Intent's CI status.

#### Scope

- Convert a few (three) existing E2E workflows, drawn from at least two
  `e2e/` feature folders, into Gherkin features. Each converted workflow keeps
  the real product entry point, integration boundaries and behavioral
  assertions it already exercises; its former `.spec.ts` case is removed, not
  kept beside the scenario.
- Step definitions form one shared step library for all E2E features: any
  feature can use any step, and no step file belongs to a single feature.
  Steps stay thin over production and the existing page objects and MakeMe
  builders, adding no duplicate wrapper to `dashboard/test-support/`
  ([Architectural North Star](../NORTH-STAR.md)).
- Scenarios run through the usual E2E entry point (`npm run test:e2e`), its
  focused selection, its proof record and the `e2e` CI job's shards, beside
  the remaining Playwright specs.
- CI collects their intent correctly: the run's CI proof summary attributes each
  scenario's outcome to its `.feature` file under the `e2e` entry, with the
  unchanged `e2e` part expectation, and Intent's CI proof for each `.feature`
  file shows its scenarios passed or failed.
- This project's Intent configuration (`.planning/open-dough.json`) declares
  the `.feature` files as Gherkin sources of the E2E Test location, so Intent
  lists each feature as an E2E Test intent file beside the specs; generated or
  runner-internal test code never appears as intent.
- Scope limits: no conversion of the remaining E2E workflows, no Cucumber in
  the other test groups, and no change to Intent's Gherkin reading or CI
  status presentation beyond what the declared location needs.

#### Key examples

- A developer reads a converted feature and can identify the starting
  conditions, the user action, and the observable outcome; the same step
  wording reused in a second feature binds to the same shared step definition.
- `npm run test:e2e -- <feature>` runs one converted scenario locally; the
  unfiltered run and the `e2e` CI shards run all three beside the specs. When an
  expected outcome fails, the proof identifies the scenario and the failed step.
- After a CI run on the story's revision, the CI proof summary lists each
  converted scenario under `e2e` with its `.feature` path, and Intent's CI
  proof for that `.feature` file shows it passed.
- Intent's browse of this project's E2E Test location shows each `.feature`
  file, highlighted as Gherkin, and no generated test file.
