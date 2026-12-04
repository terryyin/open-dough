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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/976-answer-ci-follow-up-cards-within-the-read-limit/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"20cd178b8a62863d8633f82190f70214d9a4bbe070c6ab51c0bfb04fe0ace4e3","plan":"70a337bcb4b6c09a47cee92e4ee54564588bd1690c15bccd86c6146eba6beb82"}}
```

#### Goal

A developer opening Recently done for a project with a long follow-up history
sees its automatic CI follow-up cards within the existing 30-second read
limit. If the cards read fails, the section shows that the evidence is
unavailable and keeps any cards it already confirmed.

#### Scope

- On 3 December 2026, the deployed
  `GET /__project-configuration/ci-follow-up?id=open-dough` repeatedly returned
  `503 {"error":"The operation was aborted"}` after 29.5–30.1 s with 155
  candidate identities in the machine ledger. The evidence is in slices 1
  and 4 of plan 951, recoverable at
  `2e246888d:.planning/slice-plans/951-restore-live-dashboard-updates-after-a-redeploy/PLAN.md`.
- Use the published Done completion and its exact retained landing to choose
  cards. Browsing reads existing CI evidence and leaves the ledger bytes
  intact. Measure ledger read and validation separately from Git history work
  using a copy of the deployed inputs.
- Recently done shows a project-scoped failure for the latest unresolved
  cards GET. A later accepted read or stream answer clears the cue. A live
  revision stream can take over card refresh once it has answered with cards.
- This story covers the project cards read and its failure cue. Retained
  detail, CI collection, ledger cleanup and the stream's separate admission
  and ordering work are outside its scope.

#### Key examples

- With the current `open-dough` ledger, opening Recently done shows the
  matching CI follow-ups within the existing read limit.
- If the cards GET fails while the optional stream has yet to answer with
  cards, Recently done shows the failure. If a later read fails after cards
  were confirmed, the section shows the failure alongside those cards. A
  subsequent successful answer clears the cue.
- A project with no candidates returns a successful empty card set without
  verifying its trunk or walking story history.

<a id="correct-stalled-cards-reads-and-history-reader-seams"></a>

### Correct stalled cards reads and history reader seams

**Identity:** SEED-457#correct-stalled-cards-reads-and-history-reader-seams

#### Goal

A developer using Recently done sees the follow-up failure cue and a fresh
read when a cards read stalls, instead of stale cards with no cue. Maintainers
of the dashboard history reader change profile-path reads and shared
completion lookups through one public member and the mounted refresh's own
typed lookups, without test-only seams or a growing test fake.

#### Scope

- A cards read still unanswered at the existing 30-second read limit counts
  as a failed read; the next polling tick reads again.
- The mounted refresh owns its shared completion lookups; the module-level
  registry and its optional injection go, with the shared-lookup spec's
  repeated departure check.
- The published story history exposes one profile-path member, and the
  in-memory history fake shrinks to match.

Plan: [Correct stalled cards reads and history reader seams](../slice-plans/977-correct-stalled-cards-reads-and-history-reader-seams/PLAN.md)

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
