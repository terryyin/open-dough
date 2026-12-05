---
id: SEED-470
status: active
scope: one story
---

# SEED-470 — Cut the slowest Distribution test cases' time

<a id="ad-hoc-work"></a>

### Cut the slowest Distribution test cases' time

**Identity:** SEED-470#ad-hoc-work
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/982-cut-slowest-distribution-case-time/PLAN.md"}
```

**Goal:** Make the slowest fifth of Distribution test cases much faster
without losing behavioral protection: replace full installed-command journeys
that only reach one decision rule with direct cases at that rule's module
contract, keep one or two real journeys per documented route, remove
overlapping cases, and remove dead production code with its tests.

**Scope:** the Node test families holding the slowest 20% of cases
(story wrap-up closure, workspace publication, refinement and Dough Land,
one-shot and recovery, CI and GitHub request, support supplier visits);
excludes managed delivery, evaluation shell checks, CI shards and skill
prose.

<a id="prove-the-installed-agreement-correction-refusal"></a>

### Prove the installed agreement-correction refusal

**Identity:** SEED-470#prove-the-installed-agreement-correction-refusal
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planless"}
```

**Goal:** A maintained test fails when `resolve-dependency --correct-agreement`
stops passing its flag to the satisfied-judgment refusal. Today the refusal is
proved only by the direct `judgedDependency` case, and the one remaining
installed `--correct-agreement` journey sends a satisfied judgment.

**Scope:** extend the existing journey in
`Distribution/tests/support/supplier-dependency-correction.test.mjs` with one
installed `--correct-agreement` run carrying a waiting judgment, asserting the
refusal text ("Agreement correction requires an evidenced satisfied condition
judgment … Nothing was written.") and a byte-for-byte unchanged agreement.
Product behavior is unchanged.

**Evidence:** Intent Coverage check at `38558beb8` during SEED-470#ad-hoc-work
wrap-up: changing `judgedDependency(payload, values.identity, correcting)` to
pass `false` in `product-backlog-dependency-resolution.mjs` left every
maintained supplier test green, while a scratch installed-CLI witness wrote the
revised condition with exit 0. The witness passed again after restoration. The
gap came from slice 1 deleting
`supplier-dependency-correction-refusal.test.mjs`, whose rows were mapped only
to direct cases.
