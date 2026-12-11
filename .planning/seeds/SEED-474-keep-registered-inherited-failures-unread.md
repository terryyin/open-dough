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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1004-keep-registered-inherited-failures-unread/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"fcd1f8cc5b7b62ab7873894dab0441b9b6618f130079960467fe0eae40bbff74","plan":"ceacc22c66ebc7b2110b18cf9b40c4f649d87534ca09698cf9073426b8590510"}}
```

#### Goal

A coordinator completing an excluded revision whose inherited CI source
failed still receives its own source's failure as an actionable notification.
Protect that guarantee against regressions: completion must leave the source's
`CI_FAILURE` unread, not merely return a failure verdict and retain observation.

#### Scope

- Strengthen proof of the existing completion contract for a failed inherited
  source registered by this execution. Exercise the actual mailbox delivery
  state, not just a receipt field or the presence of a recorded event.
- Preserve inherited-source identity, failure verdict and observer retention.
  The intent-coverage finding in
  [SEED-472's done record](../done/SEED-472_ad-hoc-work.json) at `bff77b058`
  shows that acknowledging the event on this path escaped all 15 examined
  cases; the gap predates SEED-472. No product defect was observed.
- Proof only unless the new proof exposes a defect. Exact failures, failures
  owned by another writer, success, and observer recovery keep their existing
  protection; no new completion policies, lifecycle journeys or host-delivery
  machinery are in scope.

#### Key examples

- This execution registered source A; CI failed A and its actionable failure
  event is unread. An excluded descendant D inherits A's result.
  Completing D returns failure from registered A, retains the observer,
  leaves delivery progress unchanged and leaves A's specific event unread.
- The check distinguishes a regression that acknowledges the inherited
  registered failure while returning the same failure receipt and retention:
  the check fails with that fault and passes with the original behavior.

#### Evaluation

One inexpensive in-process case exercises completion over polled local Git
history, real mailbox persistence and an explicitly published failure event.
Only the external provider facts and worker liveness are substituted.
