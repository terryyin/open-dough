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
