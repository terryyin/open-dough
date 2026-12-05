---
id: SEED-470
status: active
scope: one story
---

# SEED-470 — Prove the installed agreement-correction refusal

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
