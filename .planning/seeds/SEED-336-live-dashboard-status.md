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

<a id="tighten-review-stream-ordering-and-ownership"></a>

### Tighten review stream ordering and ownership

**Identity:** SEED-336#tighten-review-stream-ordering-and-ownership
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/932-tighten-review-stream-ordering-and-ownership/PLAN.md","assessment":"not-ready","reasons":["Slice 3 premise unobserved: the surviving backend proofs (authenticated-read-revision-stream-reviews.spec.ts, story-review-state-admission.spec.ts) were not shown to fail with the announcement or sequence increment scratch-removed; the preparation scratch product edit was refused."],"basis":{"document":"30775ec6acd947c9a7f3926f7a4a27708ec3df3758e42754227cb16094893e2c","plan":"5ccbc34dcb71a18ff828f5b0c200430e5cae6cfeaadeee92cb463db2571eebac"}}
```

**Goal.** Maintainers changing how the page orders review answers can trust
that a stale review read answering after a newer streamed change fails a
test. The next status that streams on the same connection finds the page's
shared reads and polled settings free of review streaming. Developers keep
the same review cues.

**Scope.** Bounded retrospective correction of
[Keep review cues current with SSE](https://github.com/terryyin/open-dough/blob/89ab111313b10ffd2b320f9e9eb5c33de76decfd/.planning/seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse)
(SEED-335#keep-review-cues-current-with-sse, commits `5073e31e0..a1ae4f930`).
Every review read answers ordered marks, and the escape that let an unordered
answer replace the shown one is removed. A mount case proves the ordering.
Review states own their streamed page state, so the shared page holder and
the polled local setting return to their pre-story contracts. Remove one
duplicated backend case and one redundant e2e save step. Product promises stay
as they are.

**Plan:** [932 Tighten review stream ordering and ownership](../slice-plans/932-tighten-review-stream-ordering-and-ownership/PLAN.md)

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
{"schemaVersion":1,"identity":"SEED-336#stream-ci-follow-up-status","dependencies":[{"supplier":{"identity":"SEED-335#keep-review-cues-current-with-sse","href":"seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse"},"implementation":"A typed machine-local event ask on the single revision stream, delivered from an in-process change announcement, with the page's stream hold and release suspending and resuming a recurring local read","rationale":"CI follow-up cards ride the same revision stream, change notification and page hold/release seam that the Taken review-cue story is building in requestedRevisionStream.ts, revisionCheckRead.ts and revisionStreamSchedule.ts. Starting first would make this story design that seam itself in parallel, duplicating the supplier's work and forcing two competing stream contracts.","condition":"On the integrated trunk, a streaming page receives story review states on its one revision stream connection at open and on each saved change, makes no recurring review GET while it holds the stream, and resumes its recurring read when the stream is released.","state":"satisfied","resolution":{"revision":"89ab111313b10ffd2b320f9e9eb5c33de76decfd","path":".planning/seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse","summary":"Directly satisfied. A revision stream asked with reviews=1 (RevisionStreamAsk in dashboard/server/requestedRevisionStream.ts) writes a review-states event with every configured project's states at open and one per change saved through the per-server ReviewStateChanges (dashboard/backend-tests/observation/authenticated-read-revision-stream-reviews.spec.ts). The page's review state stops its recurring read once the held stream answers and resumes one interval after release (dashboard/src/storyReviewStates.ts, reviewStateStream.ts; frontend-tests/sessions/recently-done-review-stream-mount.spec.ts: 0 review reads in a quiet streaming minute, gap then reopen reconciles). Two pages: e2e/stories/recently-done-review-state-refresh.spec.ts, 0 review GETs on the other page. Integrated at c49ef4910 on origin/main. Note: correction SEED-336#tighten-review-stream-ordering-and-ownership (plan 932) moves the review page-store into review-owned state without changing these behaviors.\nCondition satisfied: On the integrated trunk, a streaming page receives story review states on its one revision stream connection at open and on each saved change, makes no recurring review GET while it holds the stream, and resumes its recurring read when the stream is released.\nAccepted integration: c49ef4910e11701316d0ca6411083b945029cf5b on origin/refs/heads/main."}}]}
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
