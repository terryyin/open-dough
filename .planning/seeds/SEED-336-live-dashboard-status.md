---
id: SEED-336
status: active
planted: 2026-11-13
planted_during: Terry requested a staged move of live dashboard status to SSE after observing staggered Needs review flashes
trigger_when: selected from the product backlog
scope: five stories
---

# SEED-336 — Keep dashboard status current with SSE

## Why this matters

Developers monitoring work need a steady view of published and machine-local
status. Board observation now reads published work from Git, yet a GitHub
rate limit still stops it: the page holds back its Board reads and revision
stream until the wait ends.
Local review state and sidebar links are polled independently, which adds
requests and can make **Needs review** flash. Session status, CI follow-up, and
host status have their own browser refresh schedules.

## Alternatives and rollout

Keeping the current behavior or manually refreshing leaves avoidable requests
and delays. Retaining settled review links alone would remove a source of
flicker, and belongs in the review story. Keeping Git-backed observation
running through GitHub backoff first, and saying only what still waits for
GitHub, gives developers a current Board and keeps one connection that can
carry local updates. Then
bring review, session, CI follow-up, and host status onto that connection in
order of user value. Each story delivers a usable view when later work waits.
Host status comes last because its current sampler is already shared and the
browser only reads it while the sidebar is visible.

Follow [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them).
Use [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md) to
compare update latency, requests, transferred bytes, and backend work with the
current behavior as the stories land. Terminal traffic stays on WebSocket.
For all five stories, SSE events, snapshots, and HTTP fallbacks map directly to
the same domain concepts, identities, and meanings, sharing one typed contract
between `dashboard/server/` and `dashboard/src/` under
[ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
and the [Architectural North Star](../NORTH-STAR.md). Keep `e2e/` to one or two
representative streaming journeys; prove backend observation/retry rules in
plain Node Vitest on strongly typed handlers (testing the wire directly only for
SSE framing), prove UI status/cue components in plain Vitest + embedded headless
Chromium without `@playwright/test` or page objects, and add no wrappers or
instrumentation to `test-support` (only MakeMe data builders and `e2e/` page
objects are permitted; any touch outside them removes from `test-support`).
For each status, the unit test suite should be able to
[render the owning view](../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability) from its typed status
and construct the observation handler with only that status’s dependencies.
[History payloads](SEED-337-dashboard-history-reads.md#read-only-the-history-the-dashboard-needs)
have their own story.

## Story decomposition

<a id="show-github-retry-on-the-dashboard"></a>

### Keep the Board current through GitHub backoff

**Identity:** SEED-336#show-github-retry-on-the-dashboard
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/612-show-github-retry-on-the-dashboard/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"3c92323b55688ea9c0874cbf0d665be27988f2ec2d96a6a85a5b5165328f618e","plan":"7243df5a467c40b29a23df4b2d9d925621bdb80f925834567c85c6aa585e8363"}}
```

#### Goal

A developer watching the Board during a GitHub rate limit keeps seeing
published work advance, because observation that Git answers no longer waits
for GitHub. Only the detail that GitHub alone can supply says it waits, and
when it is read again.

#### Scope

- While the request owner holds GitHub reads back, reads that local Git
  answers keep running at their ordinary pace on the local read boundary and in
  the page: the revision stream (with or without watched story branches), the
  HTTP revision check, branch heads of Taken entries, and the published Board
  records and files read at a pin.
- Reads that ask GitHub stay held until the owner's wait ends: a profile
  addition's GitHub account (the human credited and avatar) and GitHub Actions
  CI status, proof and comparison. Each reports its own wait where it is
  shown, and the page reads it once on its own when the wait ends.
- The rate-limit notice near the published source summary names what waits for
  GitHub and when it is read again; it no longer says that checks or the
  published work wait.
- A visible streaming page keeps its connection through the wait. A first
  visit during a wait reads the published work from Git.

#### Scope limits and restrictions

Required restriction: no GitHub request before the request owner's wait ends,
and a later directed wait moves the reported time. GitHub sets the wait;
asking early risks a longer one. The request owner remains the only admission
authority.

Not undertaken: backend-owned retry scheduling or SSE retry status, changes to
the owner's passive cooldown operation, Review changes reads (such as a Taken
story's branch head resolved through GitHub), CI adapter projects whose CI is
not GitHub, a manual retry, and review, session, CI follow-up and host
streaming (their own stories). Transient read failure meanings, local auth and
the HTTP/1.1 stream budget are unchanged.

#### Key examples

1. Visible streaming page shows snapshot A and watches a Taken entry's story
   branch; GitHub limits reads until T; trunk advances to B and the branch
   moves → before T the page shows B and the new branch head on the same
   connection, with zero GitHub requests.
2. HTTP fallback page during the same wait → its revision checks and Board
   reads answer from Git and the Board advances to B; zero GitHub requests
   before T.
3. A newly added profile's GitHub account is withheld by the wait → the roster
   and detail show the human as waiting for GitHub until T while the rest of
   the Board stays current; at T the page reads that account once and credits
   the human without a reload. A later directed wait moves T without a request.
4. A Done story's GitHub Actions CI comparison is opened during the wait → it
   says it waits for GitHub until T, then reads once at T.
5. First visit to a project during a wait → the Board opens from Git; only the
   GitHub-backed detail reports its wait.

<a id="keep-review-cues-current-with-sse"></a>

### Keep review cues current with SSE

**Identity:** SEED-335#keep-review-cues-current-with-sse
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer can scan **Recently done sessions** while its **Needs review**
labels stay steady. Saving a review updates the Board and linked sidebar rows
on the same page immediately and reaches other connected pages on the same
dashboard through server-sent events (SSE), without waiting for a poll.

#### Scope to refine

- Reuse the existing SSE connection across projects (no extra connection or
  recurring review GET per project); reconnect catches up, and failed saves keep
  the last confirmed state without announcing a change.
- Resolve shown rows' completed-story links on evidence change or needed
  recovery, reusing confirmed links while reads are pending so settled rows do
  not flash (`storyReviewStates.ts` and `recentlyDoneShownLinks.ts` currently
  poll every 15 s; `00295c11c`); preserve published done-story and Ad hoc
  association rules (unverified links supply no warning).
- Keep SSE and local review updates live during GitHub backoff using
  [Keep the Board current through GitHub backoff](#show-github-retry-on-the-dashboard),
  reuse the HTTP/1.1 stream budget with catch-up for dropped/slotless pages, and
  keep the local review file distinct from published completion under
  [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state).

#### Key examples to refine

1. Quiet visible page streaming linked rows from two projects over a controlled
   minute → zero disappearing labels, zero recurring review or unchanged-link
   GETs, and no extra SSE connection (measured against baseline).
2. Two pages showing linked rows for one story → **Mark as reviewed** /
   **Unreview** updates both without periodic refresh while other projects keep
   independent state.
3. GitHub rate-limits reads while two pages stream → snapshot and rate-limit
   notice stay visible, saved reviews reach the other page with zero review or
   GitHub GETs during the wait, and published updates resume afterward.
4. Stream drops while another page saves → cues stay visible during the gap,
   first usable observation reconciles them, and revealing older rows or new
   publications never flashes settled rows.

<a id="stream-session-status"></a>

### See session status change live

**Identity:** SEED-336#stream-session-status
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer watching the Board and Sessions sidebar sees a session start,
wait for input, report, or finish as soon as the dashboard observes it.

#### Scope and evaluation

- Reuse the shared dashboard stream and the existing server-side machine-session
  observation across projects. Keep explicit post-action reads and catch-up
  where needed. Share native host sampling where a host requires it, and send
  compact changes or a revision notification rather than repeating snapshots.
- A session changes while two pages are open. Each page reflects the same
  observed state and attention cue, without steady overview GETs or a second
  observation loop for each tab. Feedback maintenance can reuse the same live
  session state where it currently polls that overview. An idle tab should
  consume less traffic than the current conditional polling baseline.

Faster session visibility is useful before CI follow-up or host status migrates.

<a id="stream-ci-follow-up-status"></a>

### See CI follow-up status change live

**Identity:** SEED-336#stream-ci-follow-up-status
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer watching a completed story sees an automatic CI follow-up start
and then settle when the dashboard records the result.

#### Scope and evaluation

Use the shared stream for changes to the existing CI follow-up status. A
visible done card updates from rerun in progress to the settled outcome, with
its existing explanation and evidence links, without recurring CI follow-up
GETs on a streaming page. A page catching up reads the current recorded state.
This delivers live card feedback independently of host status.

<a id="stream-host-status"></a>

### See host status while the sidebar is open

**Identity:** SEED-336#stream-host-status
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer viewing the Sessions sidebar sees current CPU and free-disk
figures, with one shared backend sample for interested pages.

#### Scope and evaluation

Use the shared stream while the status is in view. Opening two sidebars shows
their host figures without recurring per-page host-status GETs. Closing the
last interested sidebar or hiding its page ends the sampling demand. Preserve
the meaning and availability of the existing figures. Compare the traffic and
sampling cost with the existing shared, visibility-scoped polling before
keeping the migration. It is the first story to defer if the gain is too small.
