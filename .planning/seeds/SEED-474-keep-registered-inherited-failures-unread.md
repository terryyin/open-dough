---
id: SEED-474
status: active
planted: 2026-12-09
planted_during: SEED-472 wrap-up Intent Coverage check at bff77b058 confirmed a missing test path
trigger_when: selected from the product backlog
scope: one story
---

# SEED-474 — Keep registered inherited failures unread

<a id="keep-registered-inherited-failures-unread"></a>

### Keep registered inherited failures unread

**Identity:** SEED-474#keep-registered-inherited-failures-unread
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A coordinator completing a revision that CI skipped still receives its own
source's failure as an actionable notification. When an excluded revision's
inherited source failed and this execution registered it,
`complete-revision` must leave that source's `CI_FAILURE` unread, not only
return a failure verdict and retain the observer.

#### Scope

- Proof only, unless the proof exposes a product defect. No maintained check
  pairs a real `CI_FAILURE` on a registered inherited source with a
  delivery-progress assertion: the Intent Coverage check at `bff77b058`
  marked that event read in `completeRevision`
  (`Distribution/src/skills/dough-execute-plan/scripts/ci-mailbox-complete.mjs`)
  and all 15 cases of `ci-excluded-revision-poll-cases.mjs`,
  `ci-excluded-revision-completion-cases.mjs` and
  `ci-mailbox-complete-retain-cases.mjs` stayed green.
  `ci-mailbox-complete-retain-cases.mjs` proves the unread rule only for exact
  failures. The gap predates SEED-472.

#### Key examples

- A `CI_FAILURE` for the registered source is published before
  `complete(tip)` over polled history: the receipt is a failure, delivery
  progress is unchanged and the event is still unread.
- The same case fails when `completeRevision` records delivery progress for
  an inherited registered failure.

#### Evaluation

The new case fails under that fault and passes on trunk, at the cost of an
in-process case (about 0.1 s).
