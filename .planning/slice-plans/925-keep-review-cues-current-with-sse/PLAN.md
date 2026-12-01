# Keep review cues current with SSE

**Identity:** SEED-335#keep-review-cues-current-with-sse
**Source:** [Story](../../seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse)

## Goal and scope

A page holding the revision stream receives story review states for every
project it shows on that one connection: the current states at each open, then
every saved change. It makes no recurring review GET. Pages without a slot, or
between stream opens, keep today's recurring read. Shown sidebar rows keep
their confirmed completed-story links until a new answer replaces them, and a
linked row is not read again while its evidence is unchanged. The story's six
examples define the promised journey.

Excluded (story scope limits): review changes written outside this dashboard
process reaching a streaming page before its stream reopens; a second or
per-project stream; session and CI follow-up streaming; changes to the
HTTP/1.1 stream budget, review-state meanings or save rules. Story notes keep
their own recurring read. This plan authorizes no implementation by itself.

[Keep the Board current through GitHub backoff](https://github.com/terryyin/open-dough/blob/bd614b273613baad1643384f3361b6491fd2f123/.planning/seeds/SEED-336-live-dashboard-status.md#show-github-retry-on-the-dashboard)
landed the open stream that example 3 needs. Before slice 3, recheck the
`RevisionSample` subscription in `revisionStreamSchedule.ts` and
`revisionCheckRead.ts` and the `limit*`/`limited*` E2E fixtures. Extend the
existing subscription with review events.

## Architecture and PFE

Follow Accepted [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
(the local review file stays machine-local operational state, apart from
published completion) and
[ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution):
the stream event, the GET/POST answer and the store share one typed contract in
`dashboard/src/storyReviewState.ts`, mapping the existing `StoryReviewMark`
concept directly. North Star topics this plan follows
([.planning/NORTH-STAR.md](../../NORTH-STAR.md)):

- **Make production code directly testable instead of growing test support** —
  no new helper or wrapper in `dashboard/test-support/`; the new server
  collaborator is an optional install parameter so existing test-support call
  sites stay untouched; the frame stub change lives in `frontend-tests/`.
- **Plain Vitest for unit tests; Playwright only for E2E** — server delivery in
  Node Vitest on typed handlers (raw HTTP only for SSE framing), cue and link
  behavior in Vitest Browser Mode, one `e2e/` journey.
- **Act as soon as the page allows** — new frontend cases act directly and wait
  only on retrying assertions.

PFE at `4bf3e2366`:

| Responsibility | Existing owner and disposition |
| --- | --- |
| Review state storage and change | `dashboard/server/storyReviewStates.ts` (`changeReviewState`). Reuse; after a successful replace, announce the project's answer to a new per-server `ReviewStateChanges` collaborator. A refused or failed save announces nothing. |
| Per-server shared state across boundaries | `localBoundaries()` already creates one `ProjectRefresh` per server and passes it to two installs. Create one `ReviewStateChanges` there the same way and pass it to `installProjectConfigurationMiddleware` and `installAuthenticatedReadMiddleware` as an optional last parameter (default: a private instance), so the ~10 direct test call sites, including `test-support/support/inProcessAuthenticatedRead.ts`, stay unchanged. |
| Stream wire | `requestedRevisionStream.ts` (`RevisionStreamAsk`), `revisionStreamObservation.ts` (`open`), `revisionStreamEvents.ts`. Extend: a typed `reviews` ask (`reviews=1`); such a stream writes one `event: review-states` frame with every configured project's states at open and one per later change, until it closes. Revision frames are unchanged. |
| Browser stream adapter | `src/revisionCheckRead.ts` (`subscribePublishedRevision`, 232 lines). Add the `reviews` parameter and a `review-states` listener decoding the shared schema into an `onReviewStates` handler. |
| Stream lifecycle | `src/revisionStreamSchedule.ts` (242 lines) keeps one subscription for the visible project across revision and head changes. Pass the handler through and report held/released to the review store; no other change. |
| Page review state | `src/storyReviewStates.ts` over `src/localSettingState.ts` (recurring read at `checkIntervalMs`, 15 s). Review states gain streamed delivery: while the page holds a stream the recurring read stops; at release it resumes after one interval (no read at release), and a reopen's snapshot replaces it. `storyNotes.ts` keeps the unchanged recurring behavior. |
| Answer order | `localSettingState` orders only its own requests. Every review answer and event carries the serving dashboard server instance (`serverInstance`, one per mounted server) and change sequence; the page keeps the newest from the current instance and accepts any from a new instance. |
| Shown links | `src/recentlyDoneShownLinks.ts` (`useShownDoneLinks`, 140 lines) returns `undefined` whenever its context changes and re-reads every 15 s. Keep confirmed links per row key until a new answer replaces them; re-read a project's catalog only while one of its listed rows lacks a confirmed link, or when the context changes. |

File sizes: every expected edit stays at or under 250 lines except
`frontend-tests/navigation/board-frame-observation-supply.ts` (255 now). Slice
2 moves its machine read supply (lines 207–230, `MachineReadSource`) into its
own module beside it, a cohesive seam (machine sessions vs published
observation); its nine importing specs keep their imports through the existing
entry. `revisionStreamSchedule.ts` (242) and `authenticatedRead.ts` (240) take
only a few lines; if either passes 250, move the schedule's silence watchdog or
the stream admission branch into its own module in the same slice.
`recently-done-review-cue-mount.spec.ts` (248) gets new cases in a new spec
file instead of growing.

## Decisive premises and preparation observations

Observed 2026-12-01 in this owned workspace at `4bf3e2366` after `npm ci`
(exit 0), on AC power, load average about 6–7. Every scratch edit was reverted;
`git status` showed only planning files afterwards.

| Premise and consuming operation | Result-bearing observation | Unverified remainder |
| --- | --- | --- |
| Adding a frame to every stream open is safe for existing stream consumers (slice 1). | **False.** Scratch: one `event: review-states` frame written at every open in `RevisionStreamObservation.open`; Command A: 4 failures (`first answer at open`, `one verified check answers overlapping streams`, `a live page keeps shared observations`, `a watched stream reports a standing core wait`), because `rawHttp.ts` `nextEvent` returns every `data:` frame regardless of event name. Plan changed: review frames only on streams that ask with `reviews=1`. | None; without the ask the stream is byte-identical. |
| Review-cue mount frames hold a revision stream, so streamed delivery reaches the existing cue cases (slices 2–3). | Scratch log at the `subscribeRevision(` call in `revisionStreamSchedule.ts`; Command B: 10 subscriptions across its 8 passing cases. So these frames must answer review snapshots through their `subscribeRevision` stub, and the cases that recover a failed review read with `pollNow` move to the non-streaming path or to a late snapshot. | Other frontend readers of `reviewStates` (list below) are reached the same way; slice 3 runs them. |
| Settled rows lose **Needs review** while links are re-resolved (slice 4's claimed fix). | **Reproduced.** Scratch case: mount the cue frame with 24 older rows, wait for the linked Pygardon row's cue, hold the Pygardon catalog, reveal through row 29; Command C: once the held read was asked, `cueOf(linked row)` was `false`. This case becomes slice 4's red-first proof. | None. |
| The cross-page e2e proves another page's update only through a periodic read. | Read: `e2e/stories/recently-done-review-state-refresh.spec.ts:57` fast-forwards `checkIntervalMs` on the other page. Slice 3 rewrites it without the clock and must see it fail before its change. | Discrimination is observed red-first in slice 3. |
| Both boundaries share one per-server object. | By construction: `localBoundaries()` builds the list per server and both Vite modes and `boundaryServer.ts` mount it (its header). Slice 3's e2e proves the sharing on the real server. | None beyond slice 3's journey. |

```sh
# A: raw-stream consumers (Node backend group)
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/observation/authenticated-read-revision-stream.spec.ts dashboard/backend-tests/observation/authenticated-read-revision-check.spec.ts dashboard/backend-tests/observation/authenticated-read-revision-stream-setup-departure.spec.ts dashboard/backend-tests/observation/authenticated-read-verified-branches.spec.ts
# B: review cue mounts
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/recently-done-review-cue-mount.spec.ts
# C: the scratch reveal case, a temporary spec beside B's
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/<scratch>-mount.spec.ts
```

No paid, credentialed or developer-operated probe is needed.

Review-state consumers to run in slice 3: frontend
`stories/recently-done-session-review-mount.spec.ts`,
`stories/recently-done-review-coverage-mount.spec.ts`,
`sessions/recently-done-review-cue-mount.spec.ts`,
`sessions/agent-launch-retained-history.spec.ts`,
`test-harness/unread-page-reads.spec.ts` and the `stories/recently-done-review-state-mount.spec.ts` card journey;
backend `review/story-review-state-admission.spec.ts`; e2e
`stories/recently-done-review-state-{refresh,persistence,failed-save}.spec.ts`
and `sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts`.

## Outside-in proof

| Promise | Slice | Observable proof |
| --- | --- | --- |
| A stream that asks for review states gets every configured project's states at open and each later saved change; a refused save sends nothing; a stream without the ask is unchanged | 1 | Node Vitest: `ReviewStateChanges` with `changeReviewState` (typed, no HTTP): a save announces its project's answer and sequence; a refused change announces nothing. One raw-HTTP framing case: a `reviews=1` stream's first frame is `event: review-states` with the snapshot, and a POST from another request appears as the next review frame; Command A stays green unchanged. |
| Example 2: a save on one page updates the other without a periodic read; another project's cues are unchanged | 3 | Rewrite `recently-done-review-state-refresh.spec.ts` as the representative streaming journey: two pages, no clock fast-forward, the other page's card shows reviewed then unreviewed, a Pygardon card stays as it was, and zero review-state GETs after open (request counting on the page). Red first on current code. |
| Example 3: during a GitHub wait the save still reaches the other page with zero review or GitHub GETs | 3, 5 | The same journey runs under a GitHub limit set as the `limited-reading-*` journeys set it (`e2e/observation/rateLimitAllocation.ts`), asserting the rate-limit notice stays and no GitHub request is made during the wait. |
| Example 4: a stream gap keeps cues visible; the next open or check reconciles them | 3 | Vitest Browser Mode in a new `sessions/recently-done-review-stream-mount.spec.ts`: end the stub subscription, save through another store answer, cues stay; reopen with a snapshot (or advance one interval without a slot) reconciles. |
| Example 5: a failed save keeps the confirmed state and changes no other page | 3 | Retained `e2e/stories/recently-done-review-state-failed-save.spec.ts` (run) plus slice 1's refused-save case. |
| Example 6 and example 1's labels: revealing older rows or a new publication keeps settled labels while links are resolved again | 4 | The Command C reveal case kept as a spec (red first), plus a selected-project revision change with the catalog held. |
| Example 1: a quiet streaming minute with linked rows from two projects makes zero review or unchanged-link GETs on one connection | 3–4 | Vitest Browser Mode with fake timers: 60 s on a streaming page with linked Pygardon and Open Dough rows counts review reads, Pygardon catalog reads and subscriptions. Run first on current code in slice 3 to record the baseline (expected about 4 review reads per project and 4 Pygardon catalog reads), then 0 review reads after slice 3 and 0 catalog reads and one subscription after slice 4. |

Before each slice, apply the installed
`dough-story-refinement/references/executable-proof.md`, running the consumer
trace with terms `storyReviewStatesAnswerSchema`, `useStoryReviewStates`,
`reviewStates`, `useShownDoneLinks`, `subscribeRevision`, `RevisionStreamAsk`
and `review-states`.

## Ordered slices

### 1. A stream that asks receives review states and their changes
Type: Behavior
Status: done
Proof: slice 1 row above; Command A and `story-review-state-admission.spec.ts` green.
Accepted proof (2026-12-01, uncommitted over `d95f1ae4b`):
`dashboard/backend-tests/review/story-review-state-changes.spec.ts` (a save
announces its project's states and sequence; a failed save announces nothing),
`story-review-state-admission.spec.ts` (every answer names `serverInstance`
and sequence), and the Playwright
`observation/authenticated-read-revision-stream-reviews.spec.ts` (two
`reviews=1` streams get the snapshot first, a refused POST sends nothing, a
saved POST follows on both; an unasked stream's first data frame is the
revision answer). Command A 16/16 and e2e
`recently-done-review-state-{persistence,failed-save,refresh}` green.
Learnings for slices 3–4: the contract is `savedStoryReviewStatesSchema`
(stories) extended by `serverInstance` and `sequence` as
`storyReviewStatesAnswerSchema`; the event is `storyReviewStatesEvent`
(`review-states`) with `storyReviewStatesEventSchema` `{ projects }`.
`test:dashboard:backend` given mixed Vitest and Playwright files runs only the
Vitest ones; run Playwright backend specs in their own command.

Behavior: Given two pages' streams that ask for review states, when one
request saves a review, every such stream receives that project's states after
its opening snapshot, in order; a refused save sends nothing, and a stream
without the ask sees no review frame.

Add the typed event and the server instance and sequence to the shared
contract and the GET/POST answers; add `ReviewStateChanges`, created in
`localBoundaries()`; parse `reviews` in `RevisionStreamAsk`; write and end the
review frames with the stream's response.

### 2. Board frame machine reads in their own module
Type: Structure
Status: done
Proof: the nine specs importing `board-frame-observation-supply.ts` green, unchanged.
Accepted proof (2026-12-01): the Board frame machine (`BoardFrameMachine`,
defaults, `waitForChange`) now lives in
`frontend-tests/navigation/board-frame-machine-sessions.ts`; the mount,
`session-card-mount.ts` and `intent-read-recovery-page.tsx` build it directly,
and the observation supply (213 lines) no longer carries machine options.
Twelve frontend specs reaching it (the six direct importers, three through
those support modules, and three launch specs covering `read`, `accept` and
`waitForChange`) passed, 47 tests.

Move the `MachineReadSource` supply out of
`frontend-tests/navigation/board-frame-observation-supply.ts` so slice 3 can
add the stream stub's review snapshot without exceeding 250 lines. Enables
slice 3.

### 3. Streaming pages show review changes without a periodic read
Type: Behavior
Status: done
Proof: examples 2, 4, 5, example 3's zero-read half and the review half of
example 1 above; the listed review-state consumers green. Example 3's notice
and continued publications moved to slice 5 (split 2026-12-01).

Behavior: Given two visible pages holding the stream, when one marks a story
reviewed or unreviewed, the other page's Board card, selected story actions and
sidebar rows show it without a review GET, including during a GitHub wait; a
stream gap keeps cues and the next open or check reconciles them; a page
without a slot reads as today.

First record the quiet-minute baseline. Then: the adapter asks `reviews=1` and
decodes the event; the schedule hands it to the review store with held and
released; the store applies the newest answer and stops or resumes its
recurring read; the frame stub answers snapshots from the frame's review
source. Rework `pollNow`-based failed-review cases onto the non-streaming
path or a late snapshot, keeping each case's promise.

Accepted proof (2026-12-01): example 2 — `e2e/stories/recently-done-review-state-refresh.spec.ts`
first test, red first on `c723ce167`, then the other page shows reviewed,
unreviewed, reviewed with 0 review GETs; another project's cues —
`frontend-tests/sessions/recently-done-review-stream-mount.spec.ts` "a streamed
change of one project leaves another project's shown cues as they were";
example 3 zero-read half — the refresh spec's second test (an unselected
project's GitHub wait: 0 review GETs, no GitHub call); example 4 — the stream
mount spec's gap case; example 5 — retained failed-save e2e; example 1 review
half — the stream mount spec's quiet-minute case. Quiet minute (cue frame,
three projects): review reads 12 (4 per project) before, 0 after; Pygardon
catalog reads 0 before and after; one held subscription. Full frontend group,
18 e2e journeys (review-state, Ad hoc cue, five `revision-stream*`) and the
backend stream specs green.

Learnings: G1 is settled on the page, not the server — the recurring review
read stops only at a delivered review answer in each stream hold, so a stream
that never answers review states keeps today's path and the `pollNow` cases
needed no rework. E2E pages pre-hold both stream slots; a streaming journey
uses `test.use({ preholdRevisionStreamSlots: false })` with
`streamServerEnv` and `DOUGH_REVISION_CHECK_REUSE_MS: "0"`. A stub stream
without samples releases at the 45 s silence bound, so quiet-minute cases send
unchanged samples at the pace. A GitHub wait shows its notice only when the
selected project's own reads are refused (`publishedLimitedAllocations`,
`limiting`, `holdAuthenticatedReadsWhere`); a refusal on an unselected project
(`rateLimitAllocation.ts`) shows none. Sizing: example 3's notice needs done
records on the limited-reading fixture, which did not fit slice 3.

### 4. Settled sidebar links stay while they are resolved again
Type: Behavior
Status: done
Proof: example 6 and the link half of example 1 above;
`sessions/recently-done-review-cue-mount.spec.ts` and the Ad hoc e2e
`recently-done-sessions-review-cue-ad-hoc.spec.ts` green.

Behavior: Given settled linked rows, when older rows are revealed or the
selected project publishes, their **Needs review** labels stay while links are
resolved again; a quiet minute reads no catalog for projects whose rows are all
linked; an unlinked row keeps its recurring read until it links.

Before delegating, recheck the quiet-minute catalog premise: slice 3's cue
frame measured 0 Pygardon catalog reads in a quiet minute before and after,
not the expected 4. Find the frame and rows that make the recurring link read
observable (unlinked rows, or a context change) before relying on that count;
the reveal case (Command C) remains this slice's red-first proof.

Accepted proof (2026-12-01): `frontend-tests/sessions/recently-done-settled-links-mount.spec.ts`,
four cases red on `3748cd9bb` then green — the reveal (Command C) and a
selected-project publication with the Pygardon catalog held keep the settled
row's cue; a quiet streaming minute for all-linked projects reads 0 catalogs
and asks 0 snapshots (before: 4 and 4) on one subscription; an unlinked row's
project is read at each check (4 per minute) until it links, then 0. Full
frontend group and the Ad hoc cue and review-state refresh e2e green.

Learnings: the premise recheck found slice 3's 0 catalog reads was a
measurement artifact — a synchronous `pollNow()` loop hides reads behind an
awaited step, and the default cue frame's Taken row is in no catalog. The cue
page's `quietMinute(shown)` now advances each check with
`vi.advanceTimersByTimeAsync` and returns catalog reads, snapshot asks and
review reads; slice 3's quiet-minute case uses it and still fails (12 review
reads) with the streamed answer's read stop removed. A row whose project is
removed from configuration keeps its last confirmed link; without that
project's review states it shows no cue.

### 5. A GitHub wait keeps its notice while review changes stream
Type: Behavior
Status: done
Proof: example 3's notice and continued publications; the limited-reading
journeys and the review-state refresh e2e green.

Behavior: Given two pages streaming the selected project while GitHub limits
its reads, when one page saves a review, the other shows it with the
rate-limit notice still visible, zero review and GitHub GETs during the wait,
and a revision published during the wait still reaches it.

Extend the limited-reading fixture (`publishedLimitedAllocations` in
`dashboard/test-support/`) to publish done records, and replace the refresh
spec's unselected-project wait test with this journey, reusing
`withLaterPublication`, `publishMain` and `expectPublishedRevision`. A probe of
`e2e/observation/limited-reading-detail.spec.ts` with
`preholdRevisionStreamSlots: false` showed the notice on a streaming page.

Accepted proof (2026-12-01): the refresh spec's second test, "during the
project's GitHub wait another streaming page keeps the Board and the notice,
shows a saved review asking neither GitHub nor review states, and follows a
publication" — the selected project's reads refused (502) through
`publishedLimitedAllocations` (now also publishing `doneRecords`); the other
streaming page keeps the settled Board and one notice with the same resume
time across the save and a publication during the wait, with 0 review GETs
and no GitHub call. Red with the page's review-state delivery emptied; green
with the three limited-reading/limit-recovery journeys and
`revision-stream-lost`. No product change was needed. The other page opens
after the wait starts while the first page streams through it; the saving
page's continued stream through a GitHub hold is the supplier's
`revision-stream-lost.spec.ts`.

CI repair (run 46619930677, e2e shard 4/6, on `a1ae4f930`): the Command+Enter
close in `e2e/terminals/agent-terminal-submit-and-close.spec.ts` raced its one
prompt sessions read — the spec listed the session working only after the
press, and `rereadSessions` could be answered by an observation begun before
the Enter. The spec now lists it working before the press, and both prompt
rereads share `rereadFresh`, answered only by an observation begun after the
ask. Red with the listing held until the reread answered; 20/20 repeats and
all terminal e2e green; record `diagnosis-ci-46619930677-terminal-close.md`.

## Verification

Apply [AGENTS.md test automation](../../../AGENTS.md#test-automation):
installed `dough-makeme` and, for browser tests, `dough-page-objects` before
test changes; no `test.slow()` or timeout overrides; delegated focused proof
starts with `npm run --silent lint -- --authored &&`. Local gates per slice:
the focused commands named in its proof, dashboard typecheck for changed TS,
and staged lint. Long macOS runs: awake, AC power, `caffeinate -s -i`, with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`.

Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
as written for every local and CI failure.

ADR 0010 comparison: the quiet-minute case's before and after counts (review
reads, catalog reads, stream subscriptions) recorded in this plan. Worth
keeping: zero recurring review and unchanged-link reads on a streaming page with
no added connection, and no disappearing settled label. Bounded cost: one
snapshot frame per stream open and one small frame per save.

## Current decisions and readiness review

- Review frames go only to streams that ask (`reviews=1`): every unasked stream
  stays byte-identical, which the four raw-stream consumers require (observed).
- Ordering: server instance (`serverInstance`) plus change sequence on every
  answer and event; newest wins, and a new instance's answer is always
  accepted.
- At stream release the recurring read resumes after one interval, not at
  once, so frequent reopens at revision changes add no reads.
- No human checkpoint or trunk-only step; Story Branch or Trunk Mode is the
  executor's ordinary choice.
- Slice-plan refinement was not needed: server delivery, page delivery and
  link stability are separate proof loops, and the size-driven split of the
  frame supply is its own Structure slice before the Behavior it enables.
- Remaining concern, none blocking: slice 3 carries the e2e rewrite, the page
  store and the reworked mount cases. If it overruns, split the e2e journey
  (examples 2–3) from the gap and fallback cases (example 4) under the sizing
  rules.

## Execution complete

Product advice: no priority change. The delivered behavior meets all six
examples; the next sibling,
[See session status change live](../../seeds/SEED-336-live-dashboard-status.md#stream-session-status),
can reuse this story's pattern on the same connection: a typed ask per event
family on the revision stream (`reviews=1`), answers stamped with
`serverInstance` and sequence, and a recurring read that stops only once the
stream has answered and resumes one interval after release. One correction,
[Tighten review stream ordering and ownership](../../seeds/SEED-336-live-dashboard-status.md#tighten-review-stream-ordering-and-ownership)
([plan](../932-tighten-review-stream-ordering-and-ownership/PLAN.md)), proves
the newest-answer rule a held read could break, moves review streaming out of
the shared page state before session status widens it, and removes two
redundant cases; its plan stays not-ready until slice 3's surviving-proof
premise is observed. Process review is deferred into wrap-up with Intent
Coverage.

## Story obligations

### G1. A failed opening review snapshot leaves the stream without review states
Reported: slice 1 — "If the snapshot read fails, the stream carries on with revisions only."
Story clause: "A page without a stream slot (the HTTP/1.1 budget) or with a dropped stream
  keeps its recurring check and reads review states at that check, as today."
Disposition: proved by slice 3: `frontend-tests/sessions/recently-done-review-cue-mount.spec.ts` "pending local review evidence stays unknown and its pre-save answer cannot restore a cleared cue" (a stream without review states keeps the recurring read) and `src/storyReviewStates.ts` stopping its read only at a delivered answer

### G2. Example 3's notice and continued publications are not observed (first reported in slice 3)
Reported: slice 3 — "Example 3: notice and continued publication are not proven"
Story clause: "the Board and rate-limit notice stay, a saved review reaches the other page with zero review or
  GitHub GETs during the wait, and published updates continue."
Disposition: proved by slice 5: `e2e/stories/recently-done-review-state-refresh.spec.ts` second test (notice and resume time unchanged across the save and a publication during the wait; 0 review GETs; GitHub calls unchanged)

### G3. The receiving page opens after the GitHub wait starts (first reported in slice 5)
Reported: slice 5 — "The other page opens after the wait has started. A wait that starts while both pages are already open is not covered separately."
Story clause: "GitHub limits reads while two pages stream"
Disposition: proved by slice 5: `e2e/stories/recently-done-review-state-refresh.spec.ts` second test (the saving page streams before and through the wait's start; the receiving page streams through the save and a publication) with the supplier's `e2e/observation/revision-stream-lost.spec.ts` (a page streaming when GitHub holds keeps its stream and follows publications)
