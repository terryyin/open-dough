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
