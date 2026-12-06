# Prove the installed agreement-correction refusal

**Identity:** SEED-470#prove-the-installed-agreement-correction-refusal

**Source:** [Prove the installed agreement-correction refusal](../../seeds/SEED-470-ad-hoc-work.md#prove-the-installed-agreement-correction-refusal)

## Goal and scope

A maintained installed journey fails when `resolve-dependency
--correct-agreement` stops passing its flag to the satisfied-judgment refusal.
Extend the one existing journey in
`Distribution/tests/support/supplier-dependency-correction.test.mjs`. Do not
add a new test file or a second fixture setup. Product code stays unchanged.
The direct `judgedDependency` cases in
`supplier-dependency-agreement.test.mjs` stay as they are.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| A waiting `--correct-agreement` run through the installed CLI reaches the refusal, and the extended journey discriminates the dropped flag. | In this preparation worktree at `2ca9ee89c` with Node 24.21.0 and Homebrew Bash 5, a scratch insertion before the satisfied correction ran `resolveConsumer(f, consumer, evidence, accepted, { state: "waiting", condition: correctedCondition }, ["--correct-agreement"])`. It asserted a non-zero code, the refusal text in stderr, and unchanged `homeBytes(f)`. `bash scripts/test.sh Distribution/tests/support/supplier-dependency-correction.test.mjs` exited 0. With `judgedDependency(payload, values.identity, false)` in `product-backlog-dependency-resolution.mjs`, it exited 1 on `Expected "actual" to be strictly unequal to: 0` (actual 0). Both edits were reverted. |

## Ordered slices

### 1. Installed correction journey refuses a waiting judgment

Type: Behavior
Status: done

Behavior: the consumer holds a waiting agreement and supplier evidence is
published → the installed `resolve-dependency --correct-agreement` runs with
the corrected condition and `state: "waiting"` → it exits non-zero with
"Agreement correction requires an evidenced satisfied condition judgment …
Nothing was written." and the consumer seed is byte-for-byte unchanged. The
journey's existing satisfied correction then records the revised condition
unchanged.

Insert the waiting run immediately before the existing satisfied
`resolveConsumer` call, reusing its `evidence` and `accepted` values. Update
the file's header comment if it no longer describes the journey accurately.

Proof: focused run, then a scratch discrimination check. Pass the flag as
`false` in `product-backlog-dependency-resolution.mjs`, observe the journey
fail on the waiting run, then revert.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/supplier-dependency-correction.test.mjs
```

Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

Evidence: at the Take `c36ceac41` with Node 24.21.0, the focused command
exited 0. With the flag passed as `false`, the journey failed on the waiting
run with `Expected "actual" to be strictly unequal to: 0`; the product file was
reverted. The refactor pass was skipped because the edit stays in the slice's
subject spec and reuses the existing fixture helpers.

## Execution complete

Product advice: no change. The installed journey now discriminates the dropped flag, and nothing in the delivered test suggests new product direction.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Waiting correction is refused with its text and writes nothing | 1 | Focused journey |
| The journey fails when the flag is dropped | 1 | Scratch discrimination check |

## Plan review

Refinement was not needed: there is one slice, one changed test file and no
product change. This review found no remaining slice-specific concern.
