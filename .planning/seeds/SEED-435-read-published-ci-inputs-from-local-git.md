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

<a id="hold-automatic-start-on-unverified-git"></a>

### Hold an automatic start when the published head cannot be verified

**Identity:** SEED-435#hold-automatic-start-on-unverified-git

- **For / why.** A developer who lets the Dashboard start the next queued
  story after a landed report never gets a story started on a trunk whose
  published head nobody verified. Today the automatic start confirms any
  unread base judgment itself and starts, including when origin cannot be
  reached (`dashboard/backend-tests/launches/automatic-start.spec.ts`, "an
  unread build starts").
- **Key examples.**
  - Origin cannot be verified when the report lands: the start is held,
    names the unverified published head, and alerts once like other holds.
    No native start and no Taken claim follow.
  - The Git check succeeds but the CI provider cannot be read: the
    existing rule stands, and the start proceeds while confirming that
    unread judgment.
  - After origin recovers, the developer starts the held story through the
    existing held-start action, which judges fresh Git again.
- **Boundary.** Only the automatic start's base judgment. The manual start's
  confirmation flow, pass, running and failure rules stay as they are.
- **Source.** Product advice from the execution of
  [Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git),
  accepted by the developer on 2026-12-01.
- **Effort hypothesis.** S, medium confidence.

<a id="resolve-ci-follow-ups-and-landed-collection-at-verified-trunk"></a>

### Resolve CI follow-ups and Landed collection at the verified trunk

**Identity:** SEED-435#resolve-ci-follow-ups-and-landed-collection-at-verified-trunk

- **For / why.** A developer reading a landing's CI sees the same later-build
  ceiling and endpoints in Intent, completed CI follow-ups and Landed
  history, even when the execution checkout is absent or behind. Today Intent
  comparisons judge at the shared verified trunk, while
  `completedCiFollowUps` fetches origin into the execution checkout
  (`checkoutStoryEndpoints`) and Landed collection bounds later trunk builds
  at the checkout's `origin/<ref>` (`landedCiResolution.ts`).
- **Key examples.**
  - The execution checkout's tracking ref is behind origin: a landing's
    Landed result and its Intent comparison select the same later trunk
    build.
  - The execution checkout is absent: completed CI follow-ups still resolve
    their story endpoints from Review at the verified trunk.
  - Origin cannot be verified: both report unread rather than judging at a
    stale local ref.
- **Boundary.** Git inputs only. CI collection, retention and provider
  requests stay as they are. Retire the North Star topic "Share one refresh
  for published Dashboard Git reads" when this lands, unless another reader
  still needs it.
- **Source.** As above.
- **Effort hypothesis.** S to M, low confidence.
