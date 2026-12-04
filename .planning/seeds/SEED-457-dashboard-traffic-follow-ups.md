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
