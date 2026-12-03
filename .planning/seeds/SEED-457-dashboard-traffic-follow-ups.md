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

<a id="shrink-the-sessions-overview-response"></a>

### Shrink the Sessions overview response

**Identity:** SEED-457#shrink-the-sessions-overview-response
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/950-shrink-the-sessions-overview-response/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f92e5cc22240bf42a4bc6c748297b6263dc8a415a3c28ffde1f7163a6c047c14","plan":"bdc87554ac0ad0e1ce0a6d35429b43de7f64ba653bbf69de94c354c99271ad99"}}
```

#### Goal

A developer who leaves Development open sees current session status and
Recently done sessions while session changes transfer less overview data.

#### Scope

- Start with a five-minute measurement of the deployed Development view with
  Recently done sessions expanded, the revision stream held, and trunk and
  deployment stable throughout the window. Use the same view and comparable
  session changes in a second five-minute window on the deployed candidate.
  The prior quiet window lasted 244 seconds and had two full responses of
  about 725 kB encoded and 3.6 MB decoded each.
- Count overview requests and encoded bytes per distinct newly announced
  `machine-sessions-revision`. Record the totals, revision counts, and when
  each change reached the page. Count all overview requests in the window,
  including retries, and distinguish repeated confirmations of a held revision
  from new revisions. A window without session changes or with an interrupted
  stream cannot establish the comparison.
- Keep the small unchanged response and recover the current overview when a
  page has no usable prior revision. Reusing the existing answer fragments
  is a candidate for reducing transfer.
- The redeploy recovery story closed on 3 December 2026. It decided the
  `ci-follow-up` 503 as
  [Answer CI follow-up cards within the read limit](#answer-ci-follow-up-cards-within-the-read-limit).
  This story now owns the shared cleanup. During its wrap-up, after the
  comparison, remove the shared traffic baseline and the remaining temporary
  reports, scratch observers, captures and research notes from the observation
  and both follow-ups. Recover tracked evidence through Git.

#### Key examples

- A visible page has loaded its Sessions overview with Recently done sessions
  expanded. An open session changes status, or a session moves to Recently
  done. The stream announces a new revision and the page shows the change
  through the existing refresh path.
- A viewer asks with the current revision. The overview returns the small
  unchanged answer. A newly opened page, or a page whose held revision is
  unusable, gets a complete current view and can follow later revisions.
- Two comparable five-minute windows contain session changes. Every distinct
  newly announced revision in the comparison is reflected by the page.
  Overview requests and encoded bytes per new revision are available for
  judging the candidate against the prior deployment.

#### Acceptance

Across the matched windows, the candidate transfers at least 50% fewer
encoded overview bytes per distinct new revision, with no increase in
overview requests per revision. Each announced change reaches the page
within the existing refresh cadence. This comparison follows
[ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md).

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
