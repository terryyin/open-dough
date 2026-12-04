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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/977-correct-stalled-cards-reads-and-history-reader-seams/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"197e35b136350229ea5f94715c399647d098255883bd3f09abff80d303e91da0","plan":"8a3c93697cb7171a262f7e3c55350690f247ba0a9690b79959784068914c290a"}}
```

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
