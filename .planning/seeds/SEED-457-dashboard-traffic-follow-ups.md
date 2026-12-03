---
id: SEED-457
status: active
planted: 2026-12-03
planted_during: Terry selected two follow-ups from the deployed dashboard traffic observation
trigger_when: selected from the product backlog
scope: dashboard traffic follow-ups
---

# SEED-457 — Dashboard traffic follow-ups

## Starting evidence

The dashboard traffic baseline from
`SEED-338#observe-dashboard-traffic-after-optimization` is recoverable at
`289c9636a:docs/maintainer/dashboard-traffic-baseline.md`. After the Sessions
overview shrank, these unqueued candidates remain:

- Board re-reads only what a trunk change touched (about 1.8 MB per two
  commits).
- An unchanged answer or stream revision for the 15 s story notes poll (about
  149 kB per 300 s).
- Skip Taken-branch re-reads when the head did not move (about 113 kB
  repeated).

<a id="answer-ci-follow-up-cards-within-the-read-limit"></a>

### Answer CI follow-up cards within the read limit

**Identity:** SEED-457#answer-ci-follow-up-cards-within-the-read-limit

#### Goal

A developer looking at Recently done for a project with a long follow-up
history sees its automatic CI follow-up cards. The cards read answers within
the read limit, and a read that still fails is visible as a failure instead
of an empty card list.

#### Scope

- Starting evidence, from
  SEED-457#restore-live-dashboard-updates-after-a-redeploy slices 1 and 4
  (plan 951, recoverable at `2e246888d:.planning/slice-plans/951-restore-live-dashboard-updates-after-a-redeploy/PLAN.md`) on 3 December 2026:
  - Request: `GET /__project-configuration/ci-follow-up?id=open-dough`, the
    Recently done cards read. Every observed read answered
    `503 {"error":"The operation was aborted"}` after 29.5–30.1 s. This is
    the `readWaitLimitMs` abort, not the unreadable-document branch. The
    deployments were `0dfa587f11b9`, `90d0dfc3a5` and `b193588e5e`.
  - Likely cause, not yet timed per step: `completedFollowUps`
    (`dashboard/server/completedCiFollowUps.ts`) verifies trunk once. It then
    runs `publishedStoryEndpoints` one at a time for every candidate identity.
    The machine ledger `~/.open-dough/dashboard/ci-follow-up.json` is 128 MB.
    It holds 2,024 landings, 155 of which are open-dough candidates with
    distinct identities, and every read parses the whole ledger.
  - Visible consequence: `ciFollowUpPage.tsx` ignores a failed cards read,
    so Recently done shows no follow-up cards and no error cue. The page
    repeats the read, and each repeat costs about 30 s of server Git work.
  - Reproduction: with that ledger, run the request above with a same-origin
    `Origin` header against the serving preview.
- Time the ledger read and each Git step on the deployed data before choosing
  a remedy. Keep the read-only CI evidence boundary: browsing never acquires
  CI, and retained ledger bytes stay unchanged.
- The stream's follow-up snapshot no longer holds revision answers. This
  story owns only the cards read and its visible failure.

#### Key examples

- Recently done for `open-dough`, with the current ledger, shows its
  follow-up cards within the read limit.
- A cards read that still fails shows a failure cue on Recently done.
- A project with no follow-up candidates answers at once, as today.

<a id="prove-follow-up-order-when-a-change-overlaps-the-opening-read"></a>

### Prove follow-up order when a change overlaps the opening read

**Identity:** SEED-457#prove-follow-up-order-when-a-change-overlaps-the-opening-read
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/954-prove-follow-up-order-when-a-change-overlaps-the-opening-read/PLAN.md"}
```

#### Goal

A developer maintaining the revision stream gets a failing backend test when a
CI follow-up change announced during a stream's held opening read reaches the
page before that read's snapshot, leaving the viewer on stale cards.

#### Scope

- Add maintained backend proof at the existing stream boundary only. Plan:
  [954](../slice-plans/954-prove-follow-up-order-when-a-change-overlaps-the-opening-read/PLAN.md).
