# See CI follow-up status change live

**Identity:** SEED-336#stream-ci-follow-up-status
**Source:** [Story](../../seeds/SEED-336-live-dashboard-status.md#stream-ci-follow-up-status)

## Execution context

- Story Branch Mode in the owned workspace
  `/Users/terryyin/git/open-dough/.worktrees/see-ci-follow-up-status-change-live`,
  branch `codex/see-ci-follow-up-status-change-live`, starting revision
  `7fc01fad9cb5d19df7c2ddc4c0ebf49797e8013b`. Its creation ref names this story.
- Integration checkout `/Users/terryyin/git/open-dough`. Integration target
  `origin/refs/heads/main`. The accepted Take at
  `c4bdea600c6dd55a15e83a48158ce92f184f3d43` is also the first published base on
  `origin/refs/heads/codex/see-ci-follow-up-status-change-live`.
- Publisher `dashboard-territory.local-open-dough`, workspace author `Julia-chan`.
  Locked npm setup and dashboard typecheck passed in this checkout. Chromium
  prerequisite validation also passed.
- GitHub Actions `ci.yml` (CI), observed on the execution branch. Codex
  coordinator `codex-181489c4-eb01-4c69-9b13-79503c2750f9`, observer
  `/tmp/dough-ci-501/watch-D3PJpv`, process `41772`, session `26245`, cell `g270:9`.
- The observer received the three accepted branch revisions,
  `037de2d25d06c2f5283716e200b0248b850d9443`, `ceacba42be3621cceadd563b6bcb2c18f102dfeb`, and `e0f74af41fa1ed10df7ec193408ac8fba7989b9d`.
- Changed since readiness review. The supplied review-stream dependency has
  landed at `c49ef4910e11701316d0ca6411083b945029cf5b`. The current stream uses
  `ReviewStateChanges`, `openReviewStates`, and a machine-session channel.
  The CI follow-up read now verifies trunk through the shared project refresh.
  The named review-stream correction is still in preparation at Take.

## Goal and scope

A page holding the revision stream receives its Board project's CI follow-up
cards on that one connection: the current cards at each open, then each change
this dashboard process records. A new published revision brings a newly Done
story's card current with one read, not a periodic one. Pages without a slot,
or between stream opens, keep today's recurring read; a failed or unreadable
read keeps the last confirmed cards. The story's four examples define the
promised journey.

Excluded (story scope limits): ledger changes written by another dashboard
process reaching a streaming page before its stream reopens; a second or
per-project stream; changes to CI collection cadence, follow-up rules, card
meanings or the HTTP/1.1 stream budget. The retained follow-up
review keeps its on-demand read. This plan authorizes no implementation by
itself.

**Supplier.** The recorded dependency was satisfied by
[Keep review cues current with SSE](../../seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse)
in plan 925. The typed `reviews=1` ask, per-server `ReviewStateChanges` in
`localBoundaries()`, and the schedule's delivery and release calls to a page
store provide the integration seams. The named
[review-stream correction](../../seeds/SEED-336-live-dashboard-status.md#tighten-review-stream-ordering-and-ownership)
keeps that store in review-owned state. Keep CI follow-up page state in its own
feature boundary and reuse the stream schedule for delivery and release.

## Architecture and PFE

Follow Accepted [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#observe-workflow-outcomes-without-owning-them)
(the dashboard observes CI follow-up outcomes; the ledger stays machine-local
operational state) and
[ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution):
the stream event and the GET answer share the existing
`ciFollowUpAnswerSchema` in `dashboard/src/ciFollowUp.ts`, with no second card
shape. North Star topics this plan follows
([.planning/NORTH-STAR.md](../../NORTH-STAR.md)):

- **Make production code directly testable instead of growing test support** —
  the new server collaborator is an optional install parameter (default: a
  private instance) so existing test-support call sites stay untouched; no new
  helper or wrapper in `dashboard/test-support/`.
- **Plain Vitest for unit tests; Playwright only for E2E** — server delivery in
  Node Vitest on typed handlers (raw HTTP only for SSE framing), card delivery
  in Vitest Browser Mode, one `e2e/` journey.
- **Act as soon as the page allows** — new frontend cases act directly and
  wait only on retrying assertions.

Existing owners, inspected at `b3e24ef8f` and rechecked at execution:

| Responsibility | Existing owner and disposition |
| --- | --- |
| Card answer | `server/ciFollowUpBoundary.ts` `followUpAnswer(source, ledger, refresh, signal)` is shared by snapshots, change frames, and the card GET. One answer joins the verified trunk refresh and resolves the published completion for each distinct retained identity. Each changed answer is computed once for the project's open streams. |
| Ledger writes | `server/ciFollowUpStore.ts` uses the existing durable replacement callback. Collection and receipt admission enqueue the exact saved ledger after each local write. This preserves accepted versions during overlapping reads and avoids picking up another process's writes during a quiet pass. Each subscriber receives only answers that differ from its last confirmed answer. |
| Server lifecycle | `localBoundaries()` shares the project refresh and one `CiFollowUpChanges` between authenticated read and agent launch. Slice 1 extracted local GET admission to keep the middleware under 250 lines. |
| Page cards | `RecentlyDone.tsx` consumes `useCiFollowUps` from the feature's own page state. The revision schedule delivers transport open, card frames and release. Slice 3 adds the read on a new shown publication. |

## Decisive premises and preparation observations

Observed 2026-12-01 in this owned workspace at `b3e24ef8f` after `npm ci`
(exit 0), on AC power, load average about 5–6. Every scratch edit was
reverted; `git status` showed only planning files afterwards.

| Premise and consuming operation | Result-bearing observation | Unverified remainder |
| --- | --- | --- |
| The CI automatic-repeat e2e proves the settled card only through the page's periodic read, so a streaming rewrite is red first (slice 2). | Command E unchanged: pass. Scratch without `page.clock.runFor(15000)`: **fail** at `slow card`; the card still read `CI rerun in progress` after the ledger settled. | None. |
| That journey can hold a revision stream (slice 2). | It opened none by default (fixtures prehold slots; request log showed only two `ci-follow-up` GETs). Scratch with `preholdRevisionStreamSlots: false` and `streamServerEnv` (as `e2e/observation/revision-stream-lost.spec.ts` uses), merged with `recheckingLandedCi`: the page opened a revision stream and the journey passed. Slice 2 adds that opt-in. | The supplier's ask on that stream; rechecked before slice 1. |
| The ledger settles inside the page's own dashboard process (slice 1's in-process announcement reaches slice 2's journey). | The same scratch run: one dashboard served the stream and its own collection settled the request (`savedRepeatRequest(dashboard, 71)` reached `settled`), with no other server. Collection runs in the agent-launch boundary built by the same `localBoundaries()` as authenticated read. | None. |
| A read after a new publication answers the newly Done story's card even when the project's checkout lags origin (slice 3). | Scratch Node spec with `openFollowUpCheckout`, a seeded request, and `refs/remotes/origin/main` rewound to `completion~1`: `answerCiFollowUp` answered one card. Removing the old read-time fetch made that assertion fail with zero cards. The current reader joins the authorized verified trunk refresh. | None. |

```sh
# E: the CI automatic-repeat journey
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- e2e/intent/recently-done-ci-automatic-repeat.spec.ts
```

CI follow-up consumers to run: backend `intent/landed-ci-follow-up-reading.spec.ts`,
`intent/landed-ci-automatic-repeat.spec.ts`,
`intent/landed-ci-repeat-*.spec.ts`, `intent/landed-ci-adapter-repeat.spec.ts`;
frontend `test-harness/unread-page-reads.spec.ts` and the specs over
`intent/intent-ci-page-tree.ts`; e2e `intent/recently-done-ci-automatic-repeat.spec.ts`
and `intent/intent-ci-follow-up*.spec.ts`; plus the supplier's raw-stream
consumers (its Command A) for the unasked-stream promise.

## Outside-in proof

| Promise | Slice | Observable proof |
| --- | --- | --- |
| A stream that asks gets its project's cards at open and each changed answer after a recorded change; an unchanged answer or unreadable ledger sends nothing; an unasked stream is unchanged | 1 | Node Vitest on `CiFollowUpChanges` (typed, no HTTP): announcing a project after a ledger change delivers its new answer once to subscribers; a repeat announcement with the same answer delivers nothing; an unreadable ledger delivers nothing. One raw-HTTP framing case: a `ciFollowUps` stream's first frame is `event: ci-follow-ups` with the snapshot, and an announcement appears as the next frame. Supplier's Command A green unchanged. |
| Example 1: an in-progress card settles on a streaming page without a reload or periodic read; a quiet minute makes zero CI follow-up GETs on one connection | 2 | Rewrite `e2e/intent/recently-done-ci-automatic-repeat.spec.ts` as the representative streaming journey: stream opt-in, no `page.clock.runFor`, the card shows `Possible CI slowdown` with its timings after the ledger settles, and zero `ci-follow-up` GETs after the first. Red first (observed above). |
| Example 1's comparison | 2 | Vitest Browser Mode with fake timers: count `ciFollowUp.readCards` calls and stream subscriptions during a 60 s quiet period on a streaming page with one follow-up card. Capture startup separately before comparing the quiet periods. |
| Example 3: a page without a slot reads at its check; a stream gap keeps cards and the first reopen's snapshot reconciles | 2 | Vitest Browser Mode in a new `intent/recently-done-ci-follow-up-stream-mount.spec.ts`: a non-streaming page advances one interval to the settled card; a streaming page whose subscription ends keeps its card, and a reopen snapshot replaces it. |
| Example 4: an unreadable ledger keeps the last confirmed cards | 1–2 | Slice 1's unreadable case (nothing sent), plus a mount case where a failing read keeps the shown card. |
| Example 2: a new published revision brings a newly Done story's card | 3 | Vitest Browser Mode in `recently-done-ci-follow-up-publication.spec.ts` holds the incoming Board snapshot, then releases it. Exactly one card read follows the displayed publication. Observe the new card and no further read in the next minute. |

Before each slice, apply the installed
`dough-story-refinement/references/executable-proof.md`, running the consumer
trace with terms `useCiFollowUps`, `readCards`, `followUpAnswer`,
`ciFollowUpAnswerSchema`, `CiFollowUpCard`, `subscribeRevision` and
`ci-follow-ups`.

## Ordered slices

### 1. A stream that asks receives CI follow-up cards and their changes
Type: Behavior
Status: done
Proof: slice 1 row above; the backend CI follow-up consumers and the
supplier's raw-stream consumers green.

Behavior: Given a stream that asks for CI follow-ups, when this process's
collection records a change to its project's follow-up, the stream receives
the project's new cards after its opening snapshot; an unchanged answer, an
unreadable ledger, or another project's change sends nothing, and a stream
without the ask sees no CI follow-up frame.

Add `CiFollowUpChanges`, created in `localBoundaries()`; announce from the
follow-up pass and receipt admission through the durable write callback; use
`ciFollowUps=1` and `event: ci-follow-ups` with the `CiFollowUpAnswer` body.

Proof on the slice 1 candidate: 87 backend Vitest cases and 17 supplier
Playwright cases passed. The new typed cases observe both viewers, project
isolation, equal-answer suppression and unreadable evidence. The new wire
cases observe the opening snapshot, a changed frame and the unasked revision
answer. Distribution ledger suites, authored lint and dashboard typecheck
passed. The retained `s1-return.md` in this worktree's Git evidence directory
identifies each command, setup, assertion and terminal result. The independent
refactor shared named SSE serialization across the three typed writers.
`s1-refactor-focused.log.run.json` and `s1-refactor-reviews.log.run.json` record
the renewed wire and card GET proof.

### 2. Streaming pages show CI follow-up changes without a periodic read
Type: Behavior
Status: done
Proof: examples 1, 3 and 4 above; the frontend and e2e CI follow-up consumers
green.

Behavior: Given a visible page holding the stream with a done card whose
repeat is in progress, when collection settles the repeat, the card shows the
settled explanation, timings and review link without a CI follow-up GET; a
stream gap keeps the card and the next open reconciles it; a page without a
slot reads as today.

First record the quiet-minute baseline. Then: the adapter asks for CI
follow-ups and decodes the event; the schedule hands it to the card store with
held and released; `useCiFollowUps` applies the streamed answer and stops or
resumes its recurring read.

The mounted comparison observed one startup read before the original quiet
minute, followed by four recurring reads. The live candidate had zero recurring
reads on the same one subscription over 60 seconds. The four baseline answers
represent 856 UTF-8 JSON body bytes for the fixture (214 per answer), compared
with zero recurring card response body bytes while held. This models response
bodies and excludes transport overhead. For this single retained identity the
baseline would resolve four published completions, and the live quiet minute
would resolve zero. An initial fallback read can occur before EventSource opens.

The real phone journey failed before the change at the settled warning, with
the ledger already settled. It passed afterwards on one stream with zero new
card GETs after opening. The 93 mounted browser cases and nine Chromium
journeys passed, including fallback while slots are occupied, failed reads,
reopen, response ordering, retained detail and stream limits. The feature owns
its page state, listens for EventSource open and invalidates a prior GET when
the connection takes over. `s2-return.md` in the checkout's Git evidence
directory identifies the exact commands, terminal results and observations.
The independent refactor shared the opening and periodic card read operation.
The four renewed mount cases passed in `s2-refactor-focused.log.run.json`.

### 3. A new publication brings its follow-up card with one read
Type: Behavior
Status: done
Proof: example 2 above, the slice 2 mount and phone journeys, and G1 below.

Behavior: Given a streaming page, when the Board shows a new published
revision, the page reads its CI follow-up cards once and shows a newly Done
story's card; no recurring read follows.

The publication case failed before the change because the newly Done card had
no follow-up. With the change, the Board's displayed revision triggers one read
and the one connection stays held. The follow-up stays visible when a delayed
frame arrives with a verified revision the Board has moved past. Both the GET
and SSE reuse the card projection's verified revision without another Git check.
The amended evidence in `s3-order-return.md` records 75 browser, 55 backend and
nine Chromium cases passing with authored lint and dashboard typecheck.

## Story obligations

### G1. Preserve the newly Done card through delayed frames

Reported: slice 3 — "Independent review found that a delayed card projection at the previous verified revision can arrive after the publication read and replace the newly Done card."
Story clause: "its card shows the follow-up on that revision update."
Disposition: proved by slice 3: `dashboard/frontend-tests/intent/recently-done-ci-follow-up-publication.spec.ts`, delayed-frame case. Disabling the supersession guard erased the displayed follow-up. Restoring it preserved the card and let a current frame update it. The real card GET and raw SSE tests confirm the verified publication provenance shared by those paths.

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

## Current decisions

- The verified-trunk card read can answer the new publication on demand.
  Keeping that read with the page's displayed revision leaves the server's
  existing observation schedule in place.
- Under [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md),
  the comparison is worth keeping if a held stream has zero recurring card
  reads and shows the settled outcome when recorded. The bounded work is one
  snapshot computation per open, one per project per recorded change, and
  one card read per newly displayed published revision.

## Execution complete

Product advice: Keep the queue order. After integration this story supplies the live CI follow-up condition for the existing dashboard traffic observation.
