---
id: SEED-336
status: active
planted: 2026-11-13
planted_during: Terry requested a staged move of live dashboard status to SSE after observing staggered Needs review flashes
trigger_when: selected from the product backlog
scope: four stories
---

# SEED-336 — Keep dashboard status current with SSE

## Why this matters

Developers monitoring work need a steady view of published and machine-local
status. During a GitHub wait the Board continues following published work
from Git on its revision stream or at the fallback check cadence.
Local review state and sidebar links are polled independently, which adds
requests and can make **Needs review** flash. Session status and CI follow-up have
their own browser refresh schedules.

## Alternatives and rollout

Keeping the current behavior or manually refreshing leaves avoidable requests
and delays. Retaining settled review links alone would remove a source of
flicker, and belongs in the review story. The Board keeps its revision stream
open across published updates during GitHub backoff. Bring review, session,
and CI follow-up status onto that connection in order of user value. Each story delivers a usable view when later work waits.

Follow [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them).
Use [ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md) to
compare update latency, requests, transferred bytes, and backend work with the
current behavior as the stories land. Terminal traffic stays on WebSocket.
For all four stories, SSE events, snapshots, and HTTP fallbacks map directly to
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

<a id="keep-review-cues-current-with-sse"></a>

### Keep review cues current with SSE

**Identity:** SEED-335#keep-review-cues-current-with-sse
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-335#keep-review-cues-current-with-sse","dependencies":[{"supplier":{"identity":"SEED-336#show-github-retry-on-the-dashboard","href":"seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard"},"implementation":"Git-backed observation and an open revision stream through GitHub backoff","rationale":"Review events ride the revision stream, and key example 3 needs that stream to stay open during a GitHub wait. Starting first would make this story keep the stream open through backoff itself, duplicating the Taken supplier's work in the same stream schedule.","condition":"During GitHub backoff a visible streaming page keeps its revision stream connection open and Git-backed Board reads continue.","state":"satisfied","resolution":{"revision":"bd614b273613baad1643384f3361b6491fd2f123","path":".planning/seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard","summary":"The integrated Board follows a new trunk revision and a later watched branch movement on one open stream during a 120-second owner hold, with zero GitHub calls (e2e/observation/revision-stream-lost.spec.ts). The request owner and Git-backed Board reads remain independent, so the revision stream is available for the consumer's review events.\nCondition satisfied: During GitHub backoff a visible streaming page keeps its revision stream connection open and Git-backed Board reads continue.\nAccepted integration: 7c5b29c81b9f6fa2db03fc916a2a11d340e44c46 on origin/refs/heads/main."}}]}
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
- Review events stay live through GitHub backoff on the revision stream
  established by
  [Keep the Board current through GitHub backoff](https://github.com/terryyin/open-dough/blob/bd614b273613baad1643384f3361b6491fd2f123/.planning/seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard).
  The local review file stays distinct from published completion under
  [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state).

#### Scope limits

Not undertaken: a review change written outside this dashboard process (another
dashboard server or a direct file edit) reaches a streaming page only when its
stream reopens or the page reloads; a second stream or per-project stream;
session and CI follow-up streaming (their own stories). The HTTP/1.1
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
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-336#stream-ci-follow-up-status","dependencies":[{"supplier":{"identity":"SEED-335#keep-review-cues-current-with-sse","href":"seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse"},"implementation":"A typed machine-local event ask on the single revision stream, delivered from an in-process change announcement, with the page's stream hold and release suspending and resuming a recurring local read","rationale":"CI follow-up cards ride the same revision stream, change notification and page hold/release seam that the Taken review-cue story is building in requestedRevisionStream.ts, revisionCheckRead.ts and revisionStreamSchedule.ts. Starting first would make this story design that seam itself in parallel, duplicating the supplier's work and forcing two competing stream contracts.","condition":"On the integrated trunk, a streaming page receives story review states on its one revision stream connection at open and on each saved change, makes no recurring review GET while it holds the stream, and resumes its recurring read when the stream is released.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/927-see-ci-follow-up-status-change-live/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"53fabfa60a171cdfc70401a5d97cc80db0a341b7b5020984576d68886ed0f69e","plan":"cdb0f97a90d1019ee827237f5360690da2967aabd649d529cd33952a3a4826d1"}}
```

#### Goal

A developer watching **Recently done** sees a done card's automatic CI
follow-up change from a repeat in progress to its settled outcome as soon as
the dashboard records it, without the page re-reading CI follow-up status on a
timer.

#### Scope

- A page that holds the revision stream also receives the CI follow-up cards
  of the project its Board shows on that one connection: the current cards
  when the stream opens or reopens, then each recorded change. It makes no
  recurring CI follow-up GET and opens no extra connection. Done cards keep
  their existing kinds, explanation, timings and review link.
- A recorded change is any accepted write to the machine's CI follow-up
  ledger by this dashboard process (admission of a landing, a repeat request,
  an observed outcome). A new published revision that makes a story with a
  retained follow-up Done also brings its card current without a periodic
  read.
- A page without a stream slot (the HTTP/1.1 budget) or with a dropped stream
  keeps its recurring check and reads the cards at that check, as today. A
  failed or unreadable read keeps the last confirmed cards.
- Opening the retained follow-up review still reads its evidence on demand.

#### Scope limits

Not undertaken: a ledger change written by another dashboard process reaches
a streaming page only when its stream reopens or the page reloads; a second
or per-project stream; changes to CI collection cadence, follow-up rules,
card meanings or the HTTP/1.1 stream budget.

#### Key examples

1. A visible streaming page shows a done card whose repeat is in progress →
   collection records the repeat as recovered → the card shows the settled
   explanation, repeat time and review link without a reload, and a quiet
   minute afterwards makes zero CI follow-up GETs on one SSE connection,
   measured against the current 15-second polling (requests, bytes and the
   server's published-completion reads per answer).
2. Trunk publishes a story as Done whose landing already has a retained
   follow-up → its card shows the follow-up on that revision update.
3. One page streams and another has no stream slot → a settled outcome
   reaches the streaming page at once and the other at its next check; a
   dropped stream's first reopen reconciles with the current recorded cards.
4. The ledger becomes unreadable → shown cards keep their last confirmed
   state and no change is announced.
