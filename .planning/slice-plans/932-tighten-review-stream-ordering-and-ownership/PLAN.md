# Tighten review stream ordering and ownership

**Identity:** SEED-336#tighten-review-stream-ordering-and-ownership

**Source:** [Tighten review stream ordering and ownership](../../seeds/SEED-336-live-dashboard-status.md#tighten-review-stream-ordering-and-ownership),
a bounded retrospective correction of
[Keep review cues current with SSE](https://github.com/terryyin/open-dough/blob/89ab111313b10ffd2b320f9e9eb5c33de76decfd/.planning/seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse)
(SEED-335#keep-review-cues-current-with-sse). That story ran under plan 925
(`89ab11131:.planning/slice-plans/925-keep-review-cues-current-with-sse/PLAN.md` (before-cleanup commit),
slices 1–5). The reviewed commits are `5073e31e0`, `c723ce167`, `3748cd9bb`,
`1520542ff` and `a1ae4f930`. Its execution retrospective found the issues
below, and they were rechecked against `a1ae4f930`.

## Goal and scope

A stale review read that answers after a newer streamed change fails a
mount test, and no review answer can bypass the order. Review states own
their streamed page state. The page holder (`heldOnPagePerKey`,
`PageReadsOnPage`) and the polled local setting (`localSettingState`) go back
to their contracts from before the story, so the next status streamed on the
same connection does not widen them. Two redundant proofs are removed. Review
cues, reads and streams behave exactly as delivered.

Out of scope, kept as plan 925 decided:

- The optional `ReviewStateChanges` last parameter on
  `installProjectConfigurationMiddleware` and
  `installAuthenticatedReadMiddleware`, with its private default. Plan 925
  approved this so the ~10 direct test call sites, including
  `test-support/support/inProcessAuthenticatedRead.ts`, stay unchanged.
  Production passes the shared instance from `localBoundaries()`.
- Files at 240–249 lines (`publishedObservation.ts` 249,
  `recently-done-review-cue-mount-page.ts` 249, `board-frame-observation-supply.ts`
  246, `revisionStreamSchedule.ts` 240). They need no change until an edit
  would push one past 250.

Moving `PageReadsOnPage`'s optional `reviewStream` is in scope (slice 2),
because the prop goes away when reviews own their context.

## Current findings

1. **Proof gap and escape hatch (slice 1).** `replaces` in
   `src/storyReviewStates.ts:21-25` lets any answer that is not an
   `OrderedStoryReviewMarks` replace the shown one. Every frontend review read
   source answers a plain `Map`: `reviewStateStore` in
   `frontend-tests/stories/recently-done-review-state-mount-page.ts:45-63`,
   `frontend-tests/sessions/agent-launch-retained-history.spec.ts:124`, and
   the rejecting `unreadReviewStates` in
   `test-support/component-mount/unreadPageReads.ts:69`. The frame's
   streamed answers carry their own instance `"frame"` and counter
   (`board-frame-observation-supply.ts:90, 225-233`). So no test proves the
   story's rule that "of two answers from one server instance, the one with
   the later change sequence is kept". The preparation reproduced the gap (see
   premises). A review GET held while a newer change streams, then released,
   brings the stale **Needs review** cue back.
2. **Review streaming in shared page state (slice 2).** `heldOnPagePerKey`
   (`src/pageReads.tsx:161-173`) passes `reviewStream` to every per-key
   creator, including story notes (`storyNotes.ts:20`) and done stories
   (`doneStoriesRead.ts:35`). `PageReadsOnPage` (`:122-145`) holds the
   page's review stream. `src/localSettingState.ts` gained `replaces`,
   `offer` and `resume`, and only reviews use them.
   [See session status change live](../../seeds/SEED-336-live-dashboard-status.md#stream-session-status)
   and
   [See CI follow-up status change live](https://github.com/terryyin/open-dough/blob/52a4f46f7e3858d7ce2254228d92bd2d67f81bf6/.planning/seeds/SEED-336-live-dashboard-status.md#stream-ci-follow-up-status)
   will stream more status on the same connection and would widen both again.
3. **Misplaced page value (slice 1).** `OrderedStoryReviewMarks` is the page's
   value, but it lives in the HTTP read source module
   `src/storyReviewStatesReadSource.ts`. `src/reviewStateStream.ts` imports it
   from there.
4. **Redundant proof (slice 3).** The first case of
   `backend-tests/review/story-review-state-changes.spec.ts` repeats two
   other proofs: `story-review-state-admission.spec.ts:223` shows the sequence
   advancing on one instance, and the Playwright
   `observation/authenticated-read-revision-stream-reviews.spec.ts:57`
   delivers the sequence-1 frame to both streams. The first test of
   `e2e/stories/recently-done-review-state-refresh.spec.ts:102` saves a third
   time only to assert zero reads. Example 2 asks only for mark, then
   unreview.

## Preserved promises and constraints

- Every scope line and all six key examples of
  [SEED-335#keep-review-cues-current-with-sse](https://github.com/terryyin/open-dough/blob/89ab111313b10ffd2b320f9e9eb5c33de76decfd/.planning/seeds/SEED-336-live-dashboard-status.md#keep-review-cues-current-with-sse)
  hold, as does plan 925's proof map. In particular:
  - A streaming page makes no recurring review GET once its stream answers
    review states.
  - At release, its recurring read resumes one interval later.
  - A stream that never answers review states keeps the recurring read (G1).
  - Of two answers from one server instance, the later sequence is kept, and
    an answer from a new instance is always accepted.
  - A failed save keeps the confirmed state.
  - Story notes keep their unchanged recurring read and request ordering.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution):
  the answer, event and page value map one typed contract
  (`src/storyReviewState.ts`). The ordered marks are built from
  `StoryReviewStatesAnswer` alone.
  [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  is unchanged.
- North Star topics ([.planning/NORTH-STAR.md](../../NORTH-STAR.md)):
  - **Make production code directly testable instead of growing test
    support.** No new helper or wrapper goes in `dashboard/test-support/`.
    Test sources answer the real `OrderedStoryReviewMarks` through the
    existing case-owned `reviewStateStore`. `unreadPageReads.ts` changes
    only through the type it already uses.
  - **Plain Vitest for unit tests; Playwright only for E2E.** The ordering
    proof is a Vitest Browser Mode mount case. The e2e change only removes a
    step.
  - **Act as soon as the page allows.** The new case acts directly. It waits
    only on retrying assertions, and a later streamed change orders the
    released answer before the final check.
- [AGENTS.md](../../../AGENTS.md#test-automation) test rules:
  - Apply the installed
    [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) before
    any test edit. Frontend tests use MakeMe without page objects. For the e2e
    edit, also apply
    [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md).
  - Never use `test.slow()`, and keep default timeouts.
  - A delegated focused command starts with
    `npm run --silent lint -- --authored &&`.
  - Follow the
    [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
    as written, and carry it by link into every delegation and repair.
- The file size limit is 250 lines. Current sizes: `storyReviewStates.ts` 99,
  `localSettingState.ts` 71, `pageReads.tsx` 211, `reviewStateStream.ts` 54,
  `storyReviewStatesReadSource.ts` 49, `storyReviewState.ts` 76,
  `ConfiguredDashboard.tsx` 218,
  `recently-done-review-stream-mount.spec.ts` 70,
  `recently-done-review-state-mount-page.ts` 208,
  `story-review-state-changes.spec.ts` 70,
  `recently-done-review-state-refresh.spec.ts` 208.

## Current decisions

- **Slice 1 ordered marks.** Move `OrderedStoryReviewMarks` into its own
  module, `src/orderedStoryReviewMarks.ts`, beside the shared contract.
  `StoryReviewStatesReadSource` answers `Promise<OrderedStoryReviewMarks>`.
  `replaces` compares the instance and sequence only, with no `instanceof`.
  - `reviewStateStore` stamps every answer as one server would. It uses one
    instance name, its sequence advances on each saved change, and a read
    answers the current sequence.
  - The frame's `reviewStatesStreamed` forwards the read source's
    `serverInstance` and `sequence` and drops its own counter. A held GET and
    the streamed change must come from one instance. Otherwise a new
    instance's answer is always accepted, and the new case cannot pass.
  - `agent-launch-retained-history.spec.ts` answers from
    `reviewStateStore().read`.
- **Slice 2 ownership.** Review states own their page stream and store:
  - `heldOnPagePerKey`'s creator goes back to `(reads, key)`.
    `PageReadsOnPage` loses `reviewStream`.
  - `localSettingState` goes back to its `d95f1ae4b` contract, with no
    `replaces`, `offer` or `resume`.
  - The review stream reaches review states through their own page context,
    which `ConfiguredDashboard` provides. A page without that context gets
    an unstreamed stream it holds for its life, as `PageReadsOnPage` did.
  - Each project's review store keeps the delivered rules: ordering by stamp,
    one subscriber-driven recurring read, a stop when a streamed answer
    arrives, and a resume one interval after release. The store, its
    per-page holding and the context live in the review modules
    (`reviewStateStream.ts`, `storyReviewStates.ts`, or one new review module
    if either would pass 250).
  - The CI follow-up plan (`927-see-ci-follow-up-status-change-live`) reuses
    "the supplier's page-store pattern". The pattern is unchanged. It now
    lives in the review module, and a second real consumer may lift it into a
    shared module then.
- **Slice 3 removal.** Delete a case only after the surviving proof
  discriminates. If a survivor stays green with the behavior removed, keep
  the case and record that as a learning.
- No human checkpoint or trunk-only step. Story Branch or Trunk Mode is the
  executor's ordinary choice.

## Decisive premises

Observed in this checkout at `a1ae4f930` on 1 December 2026, on AC power with
a load average of about 4–6, using Node 24.21.0 from `.node-version`. The
scratch spec was deleted afterwards, and `git status` was clean.

| Consumer and premise | Observation and result | Unverified remainder |
| --- | --- | --- |
| Slice 1: a held review GET that answers after a newer streamed change restores the stale cue today, so the planned case fails without ordering. | A scratch `frontend-tests/sessions/zz-scratch-held-review-mount.spec.ts` was run with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/zz-scratch-held-review-mount.spec.ts`. On `openReviewCue()`, it called `pygardonReview.hold()` before `mount()` and waited for `held.asked` and one subscription. It streamed `open-dough`, then `savedElsewhere("pygardon", {identity: linked.identity, reviewed: true})` and streamed `pygardon`, and the linked cue went `false`. It then called `held.release()`, saved and streamed an Open Dough unreview, and waited for `localSessionTitle`'s cue to show `true`. The final `cueOf(linked row)` was **`true`** (expected `false`), so the stale plain-`Map` GET replaced the streamed answer. | The green half is this slice's own red-green: stamping is the change. The case stays red after the change unless the frame forwards the store's stamp (decision above). |
| Slice 2: the review mount specs discriminate the streamed read stop and its ordering. | Retained from plan 925 at `1520542ff`. With the streamed answer's read stop removed, the quiet-minute case in `recently-done-review-stream-mount.spec.ts` failed with 12 review reads. Slice 4's four `recently-done-settled-links-mount.spec.ts` cases were red on `3748cd9bb`. The `src/` and `frontend-tests/` paths these run through have not changed since (`git diff --stat 1520542ff a1ae4f930`). Slice 1 adds the ordering discrimination. | None. |
| Slice 3: once the first `story-review-state-changes.spec.ts` case is gone, the survivors still fail without its behavior. | **Not observed.** A scratch edit removing the announcement in `changeReviewState` was refused in preparation as an implementation edit. Reading `authenticated-read-revision-stream-reviews.spec.ts:96-113` shows it polls for a `sequence: 1` frame on both streams after a save. `story-review-state-admission.spec.ts:223-234` asserts `saved.sequence > before.sequence`. | Slice 3's first step: scratch-remove the announcement and the sequence increment in turn, run each survivor, and record the result. Keep the case if a survivor stays green. |
| Slice 3: the refresh spec still discriminates with its last step removed. | Retained from plan 925 slice 3. The first test was red on `c723ce167` at "the other page shows it reviewed", with no clock fast-forward. That step stays, and the zero-read count still covers the mark and the unreview. | None. |

No paid, credentialed or developer-operated probe is needed.

## Ordered slices

### 1. Order every review answer by its server stamp

Type: Structure (retrospective correction: proof gap and type escape)
Status: planned
Estimate: 15 active minutes

Structure: add `src/orderedStoryReviewMarks.ts`, with its importers
(`storyReviewStatesReadSource.ts`, `reviewStateStream.ts`,
`storyReviewStates.ts`). Make `StoryReviewStatesReadSource` answer
`OrderedStoryReviewMarks`, and remove the `instanceof` lines from `replaces`.
Stamp `reviewStateStore`'s answers, forward the stamp in the frame's
`reviewStatesStreamed`, and answer `agent-launch-retained-history.spec.ts`
from the store. Add the case "a review read answering after a newer streamed
change keeps the streamed cue" to
`frontend-tests/sessions/recently-done-review-stream-mount.spec.ts`, shaped as
the premise's scratch spec. Product behavior is unchanged, because the real
server already stamps every answer.

Proof: first show the new case red with `replaces` scratched to always
replace, then green without the scratch. Revert the scratch. Then run:

```sh
npm run --silent lint -- --authored && npx tsc --build dashboard/tsconfig.json && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:frontend -- \
  dashboard/frontend-tests/sessions/recently-done-review-stream-mount.spec.ts \
  dashboard/frontend-tests/sessions/recently-done-review-cue-mount.spec.ts \
  dashboard/frontend-tests/sessions/recently-done-settled-links-mount.spec.ts \
  dashboard/frontend-tests/sessions/agent-launch-retained-history.spec.ts \
  dashboard/frontend-tests/stories/recently-done-review-state-mount.spec.ts \
  dashboard/frontend-tests/stories/recently-done-session-review-mount.spec.ts \
  dashboard/frontend-tests/stories/recently-done-review-coverage-mount.spec.ts \
  dashboard/frontend-tests/test-harness/unread-page-reads.spec.ts
```

Before running, do the consumer trace from the installed
`dough-story-refinement/references/executable-proof.md` with the terms
`OrderedStoryReviewMarks`, `StoryReviewStatesReadSource`, `reviewStateStore`
and `reviewStatesStreamed`, and run every reader it adds.

### 2. Review states own their streamed page state

Type: Structure (retrospective correction: review streaming in shared page state)
Status: planned
Estimate: 15 active minutes

Structure: apply the slice 2 decision. `heldOnPagePerKey`, `PageReadsOnPage`
and `localSettingState` go back to their pre-story contracts. Review states
get their own page context, provided in `ConfiguredDashboard.tsx`, and their
own per-project store with the delivered ordering, stop and resume rules.
`storyNotes.ts` and `doneStoriesRead.ts` are unchanged apart from the
creator's signature. Review cues, reads and streams behave as delivered.

Proof: slice 1's new case and plan 925's stream mount cases stay green. These
include the quiet minute with 0 review reads, the stream gap, another
project's cues, and G1's "pending local review evidence stays unknown" case.
The notes cases also stay green. This slice changes the shared page holder
that every mounted reader uses, so the broader local check is the whole
frontend group. The real page's wiring is proved by the e2e review-state
journeys.

```sh
npm run --silent lint -- --authored && npx tsc --build dashboard/tsconfig.json && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:frontend && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:e2e -- \
  e2e/stories/recently-done-review-state-refresh.spec.ts \
  e2e/stories/recently-done-review-state-persistence.spec.ts \
  e2e/stories/recently-done-review-state-failed-save.spec.ts \
  e2e/sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts
```

### 3. Keep one proof each of review announcement and stream delivery

Type: Structure (retrospective correction: redundant proof)
Status: planned
Estimate: 10 active minutes

Structure: first settle the slice 3 premise. Scratch-remove the
announcement in `changeReviewState` and run the Playwright stream-reviews
spec, which must fail. Then scratch-remove the sequence increment and run
`story-review-state-admission.spec.ts`, which must fail. Revert both. Then
delete the first case of `story-review-state-changes.spec.ts` and update its
header, keeping the failed-save case. In the first test of
`recently-done-review-state-refresh.spec.ts`, assert `other.reads()` is 0 in
the unreview step, and delete the third save step. Behavior is unchanged.

Proof:

```sh
npm run --silent lint -- --authored && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/review/story-review-state-changes.spec.ts \
  dashboard/backend-tests/review/story-review-state-admission.spec.ts && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/observation/authenticated-read-revision-stream-reviews.spec.ts && \
  caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES \
  npm run --silent test:e2e -- e2e/stories/recently-done-review-state-refresh.spec.ts
```

The Playwright backend spec runs in its own command, as plan 925 found.
Record the refresh spec's first-test duration before and after the change.

## Proof ownership

| Promise or correction | Owner | Observable proof |
| --- | --- | --- |
| Of two answers from one instance, the later sequence is kept, even when a held GET answers after a streamed change | 1 | New stream mount case, red with `replaces` always replacing |
| No review answer can bypass the order | 1 | Typecheck: the read source answers `OrderedStoryReviewMarks`, and `replaces` has no `instanceof` |
| Example 2 and the quiet minute: no recurring review GET while streaming | 1, 2, 3 | Stream mount quiet-minute case; refresh e2e first test |
| Example 4: the gap keeps cues and a reopen reconciles them | 2 | Stream mount gap case |
| G1: a stream without review states keeps the recurring read | 2 | `recently-done-review-cue-mount.spec.ts` pending-evidence case |
| Story notes keep their polled read | 2 | Whole frontend group, including the story-notes specs |
| Review streaming stays out of shared page state | 2 | Typecheck: `heldOnPagePerKey` takes `(reads, key)`, and `localSettingState` has no `offer`, `resume` or `replaces` |
| A saved change is announced with the next sequence; a failed save announces nothing | 3 | Stream-reviews Playwright spec, admission spec and failed-save case, each shown to fail without the behavior |
| Examples 3, 5 and 6 | — | Unchanged specs (refresh second test, failed-save e2e, settled-links mount), run in slices 2–3 |

## Plan concerns

Slice-plan refinement was not needed. Each slice owns one finding group and
one proof loop. Findings 1 and 3 share slice 1 because the moved type is what
the read source must answer. Slice 1 comes before slice 2 so that the
ownership move is checked by the ordering proof.

One remaining concern blocks `ready`. Slice 3's discrimination of the
surviving backend proofs was not observed, because preparation could not make
a scratch product edit. Its consequence is bounded: slice 3 keeps the case
if a survivor stays green, and slices 1 and 2 do not depend on it.

## Local gate

Run each slice's focused check on a fully awake Mac on AC power under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)), with
`env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES` and the
runners' strict reporters. Apply post-change refactoring before each
delivery. Follow the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for every local and CI failure. Hosted CI runs the full groups.
