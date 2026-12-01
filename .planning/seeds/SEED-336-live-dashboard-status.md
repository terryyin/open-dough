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
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-335#keep-review-cues-current-with-sse","dependencies":[{"supplier":{"identity":"SEED-336#show-github-retry-on-the-dashboard","href":"seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard"},"implementation":"Git-backed observation and an open revision stream through GitHub backoff","rationale":"Review events ride the revision stream, and key example 3 needs that stream to stay open during a GitHub wait. Starting first would make this story keep the stream open through backoff itself, duplicating the Taken supplier's work in the same stream schedule.","condition":"During GitHub backoff a visible streaming page keeps its revision stream connection open and Git-backed Board reads continue.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/925-keep-review-cues-current-with-sse/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"69b3b8d5b54eb0b51c53b2ea3a89df913660cba685a7c156f3c82e1c651e9cde","plan":"feb5553ec04ce5228bbc87e628edf85cebc5fa63045a3fefa9f5fa4da94b32d7"}}
```

#### Goal

A developer scanning **Recently done sessions** sees its **Needs review**
labels stay steady. Saving a review updates the Board and linked sidebar rows
on the same page at once and reaches other connected pages of the same
dashboard through server-sent events (SSE), without waiting for a poll.

#### Scope

- A page that holds the revision stream also receives story review states for
  every project it shows on that one connection: the current states when the
  stream opens or reopens, then each saved change. It makes no recurring review
  GET and opens no extra connection. Review cues on the Board's done cards, the
  selected story's actions and the sidebar rows all read these states.
- A page without a stream slot (the HTTP/1.1 budget) or with a dropped stream
  keeps its recurring check and reads review states at that check, as today.
- A failed save keeps the last confirmed state and announces no change.
- Each shown sidebar row keeps its confirmed completed-story link until a new
  answer replaces it. Links are resolved again when their evidence changes (the
  selected project's revision, the shown rows, the configured projects). A
  confirmed link is not read again while its evidence is unchanged; a row
  without one, such as an unreadable catalog or a story not yet Done, keeps its
  recurring read until it links. Revealing older rows or a new publication
  never removes a settled row's label while reads are pending.
- Published done-story and Ad hoc association rules are unchanged: an
  unverified link supplies no warning.
- Review events stay live through GitHub backoff, because the stream does
  under
  [Keep the Board current through GitHub backoff](#show-github-retry-on-the-dashboard).
  The local review file stays distinct from published completion under
  [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state).

#### Scope limits

Not undertaken: a review change written outside this dashboard process (another
dashboard server or a direct file edit) reaches a streaming page only when its
stream reopens or the page reloads; a second stream or per-project stream;
session, CI follow-up and host streaming (their own stories). The HTTP/1.1
stream budget, review-state meanings and save rules are unchanged.

#### Key examples

1. A quiet visible streaming page shows linked rows from two projects for a
   controlled minute → zero disappearing labels, zero recurring review or
   unchanged-link GETs, and one SSE connection, measured against the current
   behavior.
2. Two pages show linked rows for one story → **Mark as reviewed**, then
   **Unreview**, on one page updates both pages without a periodic read; the
   other project's cues stay as they were.
3. GitHub limits reads while two pages stream → the Board and rate-limit
   notice stay, a saved review reaches the other page with zero review or
   GitHub GETs during the wait, and published updates continue.
4. The stream drops while another page saves → this page's cues stay visible
   during the gap, and the first stream reopen or check reconciles them.
5. A save fails → the card keeps its confirmed state and says it could not be
   saved; no other page changes.
6. Revealing older rows or a new publication on the selected project → settled
   rows keep their labels while their links are resolved again.

<a id="stream-session-status"></a>

### See session status change live

**Identity:** SEED-336#stream-session-status
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/925-see-session-status-change-live/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c404784e9548625e8eb652d8c81488037c5b2b84d423a45e052ab685b141e483","plan":"076414bf02fb0a0f75272ce821bee61842da4f4ec87a049b8ba01980278286f9"}}
```

#### Goal

A developer watching the Board or Sessions sidebar sees sessions start, need
input, report, and finish when the dashboard observes those changes. Two open
pages stay current without each asking the machine for the same status on a
timer.

#### Scope

- Carry machine-wide overview changes on the dashboard's existing SSE
  connection. The shared server observation supplies the same session identities,
  status and attention cues as the HTTP overview, including sessions from
  other configured projects. Keep native sampling shared; the number of
  viewers does not set its cadence.
- Keep one overview per page for the Board, sidebar and Feedback maintenance.
  A connected page reconciles its overview on a changed observation and skips
  steady overview GETs. Use a compact revision notice and read the overview
  when needed to reconcile it. Preserve prompt reads from actions and the fresh
  read after switching hosts. Retained session detail still loads on demand.
- When delivery is unavailable, visible pages use the conditional HTTP
  overview. Keep the last confirmed view while catching up and reconcile when
  the page returns or streaming recovers. Delayed reads must respect a newer
  confirmed action, including deletion. Published story progress continues to
  come from Git. CI follow-up, host status, review cues and terminal transport
  have their own delivery paths.
- Compare a quiet streaming page with the existing conditional overview
  polling under matching conditions. Count overview requests and attributable
  bytes, and check that two viewers share native sampling. Compare the delay
  from a settled changed machine observation to its visible cue. The gain is
  fewer requests and bytes at idle, and changes rendered without waiting for
  the next browser polling turn.
- Long local macOS checks need a fully awake host on AC power. The traffic
  comparison uses the same fixture, number of pages and observation cadence
  in both runs.

#### Key examples

1. Two visible pages have streams and show work from different projects. A
   session starts, is observed waiting for input, submits a report, then is
   observed Done. The matching card and sidebar views reflect each resulting
   observation and attention cue, with both viewers using the same machine
   observation and no additional SSE connection per page.
2. One page loses its stream or has no stream slot while a session changes.
   Its conditional HTTP reads bring it current while keeping settled rows
   during a failed read. When its stream recovers, or the page returns from
   hidden, it catches up and a healthy stream replaces periodic overview reads.
3. A developer switches hosts or changes a session while streaming. The action
   gets its prompt read with the existing freshness rules. An older in-flight
   answer cannot bring back a deleted row, and opening a retained session still
   fetches its full detail only when needed.
4. Feedback maintenance is open on a streaming page. A new maintenance status
   reaches the setting using the page's overview. Once the page settles, a quiet
   minute uses no periodic overview GETs and transfers fewer session-related
   bytes than conditional polling.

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
