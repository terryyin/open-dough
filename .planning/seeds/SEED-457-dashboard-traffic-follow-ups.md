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

<a id="restore-live-dashboard-updates-after-a-redeploy"></a>

### Restore live dashboard updates after a redeploy

**Identity:** SEED-457#restore-live-dashboard-updates-after-a-redeploy
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer who leaves the dashboard open through a redeploy sees live
updates resume without having to reload the page, and HTTP fallback ends once
the revision stream recovers.

#### Scope to refine

- Reproduce and diagnose the restart from the browser and server sides. In
  the traffic observation, six reopened streams sent `review-states` but no
  revision `message`, and the client aborted each about 30 seconds after it
  opened. The CI status interval recorded 19 Sessions overview requests and
  4.35 MB on the wire. A stream held on the same deployment in the next
  interval. Establish what delayed the revision message and prove that an
  already-open page receives subsequent updates after reconnecting.
- Decide the deferred `ci-follow-up` story before closing this story. Use any
  `503` body captured in the first story or during reconnect diagnosis to
  distinguish an unreadable retained follow-up document from another server
  error, and check what the developer sees. Queue a focused story if evidence
  establishes an actionable defect that remains after recovery work. Otherwise
  close the candidate and record the reason and what would warrant reopening.
  Record the disposition in the story's closure summary and give any queued
  story the evidence it needs to stand on its own.
- During wrap-up, after the first story's comparison and the `503` decision,
  remove `docs/maintainer/dashboard-traffic-baseline.md` and any remaining
  temporary reports, scratch observers, traffic captures, and research notes
  from the original observation and these two follow-ups. Git is the recovery
  source for tracked evidence. Preserve maintained regression tests and the
  ordinary story completion records.
