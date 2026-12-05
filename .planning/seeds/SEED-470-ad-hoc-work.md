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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/980-prove-the-installed-agreement-correction-refusal/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e9162d77f9280f597146b9215ad24becb80ad09acab88bc058e9cec345b70ac6","plan":"8e5737a1d23d7b5af0278c9bd1f4bb9a6c4198f50d1b57f5466f0eea6520afe8"}}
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

**Key examples:**

- A consumer holds a waiting agreement and its supplier evidence is published.
  The installed `resolve-dependency --correct-agreement` runs with a revised
  condition and `state: "waiting"`. It exits non-zero with the refusal text,
  and the consumer seed is byte-for-byte unchanged.
- The same `--correct-agreement` run with the satisfied judgment then records
  the revised condition as before.
- With `judgedDependency` handed `false` instead of the flag, the waiting run
  exits 0 and the journey fails.

**Evidence:** Intent Coverage check at `38558beb8` during SEED-470#ad-hoc-work
wrap-up: changing `judgedDependency(payload, values.identity, correcting)` to
pass `false` in `product-backlog-dependency-resolution.mjs` left every
maintained supplier test green, while a scratch installed-CLI witness wrote the
revised condition with exit 0. The witness passed again after restoration. The
gap came from slice 1 deleting
`supplier-dependency-correction-refusal.test.mjs`, whose rows were mapped only
to direct cases.
