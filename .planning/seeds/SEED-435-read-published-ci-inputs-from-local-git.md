---
id: SEED-435
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-435 — Read published Git inputs to CI from local Git

<a id="tighten-published-ci-input-proof-and-seams"></a>

### Tighten published CI input proof and seams

**Identity:** SEED-435#tighten-published-ci-input-proof-and-seams
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/924-tighten-published-ci-input-proof-and-seams/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"92f81625e3990c679fa6c0ff9f930d419f6f53140f1f7166d2772a8f292d193f","plan":"ac7b3bb3135ed738407dcba050d33bffd9a7860fa580e8d611c21a4b90ed231f"}}
```

**Goal.** Maintainers changing how CI and Review read published Git can trust
that a regression in launch freshness or first-parent judgment fails a test.
They also get one rule for a Taken story's claim and branch tip, so Review
and CI comparison cannot drift apart again. Developers then see the same
answer in Review as in CI comparison when the branch could not be verified.

**Scope.** Bounded retrospective correction of
[Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
(commits `514e91cc6..f2f064956`). Add a launch-base freshness proof that can
fail and a first-parent proof, both in Vitest. Remove the E2E cases those
proofs replace. Make Review and comparison share one Taken claim-and-tip
resolution. Collapse the comparison source's endpoint reads into one read
that names its phase. Require the shared refresh below `AgentLaunches`.
Remove dead residue and one duplicated retained-order case. Product promises
stay as they are.

**Plan:** [924 Tighten published CI input proof and seams](../slice-plans/924-tighten-published-ci-input-proof-and-seams/PLAN.md)
