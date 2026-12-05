---
id: SEED-469
status: active
planted: 2026-12-05
planted_during: Investigation of the SEED-468 wrap-up timeout
trigger_when: selected from the product backlog
scope: one story
---

# SEED-469 — CI status for excluded commits

<a id="ride-out-a-failed-inherited-source-read"></a>

### Ride out a failed read of the inherited CI source

**Identity:** SEED-469#ride-out-a-failed-inherited-source-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/983-ride-out-a-failed-inherited-source-read/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e973985024cf598f7503371fd2677e084157450b1a77d2550fa44a7d95907e9a","plan":"abe4722c46411f8991e1c9f212459e4a083d7cc873887badd6872c5081bdc620"}}
```

#### Goal

A developer or agent completing a revision excluded from CI gets the source
run's verdict even when one provider read of that run fails. The CI tests
that describe a revision with no run of its own state when a parent's run
answers for it and when it does not.

#### Scope

Correction from the execution retrospective of
Inherit CI status through commits excluded from CI (`97ac1972962c90e17db9e54dbe40c23509fec6ed:.planning/seeds/SEED-469-inherit-ci-status-through-skipped-commits.md`, section `inherit-ci-status-through-skipped-commits`).
A failed read of the source attempt counts toward the observer's existing
consecutive-error tolerance, and persistent failure ends as unavailable
observation. A source attempt that is not the listed run on the selected
target and check stays an immediate explained gap. A saved inherited success
keeps one identity whoever registered its source. The older missing-run
tests name their precondition, and cases the excluded-revision range cases
already prove are removed. The trunk finish tests carry the name of what
they cover. Workflow triggers, the exclusion proof and the receipt's other
fields stay as delivered.
[Plan](../slice-plans/983-ride-out-a-failed-inherited-source-read/PLAN.md).
