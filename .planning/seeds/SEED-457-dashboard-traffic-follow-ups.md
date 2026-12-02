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

[Dashboard traffic baseline](../../docs/maintainer/dashboard-traffic-baseline.md#conclusions)
records the deployed observations from
`SEED-338#observe-dashboard-traffic-after-optimization`. The report is
recoverable at Git revision `289c9636a` after cleanup.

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
