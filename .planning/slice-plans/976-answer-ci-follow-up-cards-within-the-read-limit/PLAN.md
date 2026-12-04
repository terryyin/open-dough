# Answer CI follow-up cards within the read limit

**Identity:** SEED-457#answer-ci-follow-up-cards-within-the-read-limit

**Source:** [Answer CI follow-up cards within the read limit](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#answer-ci-follow-up-cards-within-the-read-limit)

## Goal and scope

Recently done shows the project's published Done stories' automatic CI
follow-ups within the existing 30-second cards-read limit. It distinguishes
an unresolved read failure from a successful empty answer and retains
confirmed cards while a failed read recovers.

Keep the same exact story completion and landing eligibility, read-only CI
boundary, and original ledger bytes. This plan covers the project cards GET,
its use by Recently done, and the shared snapshot computation. The retained
detail contract, CI collection, ledger cleanup, and the stream ordering
correction in [plan 954](https://github.com/terryyin/open-dough/blob/f8c591825127357ff8b9d8cc57a079b2ca8a0ff7/.planning/slice-plans/954-prove-follow-up-order-when-a-change-overlaps-the-opening-read/PLAN.md)
are outside this plan.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  and [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  keep origin authoritative. Verify trunk through the mounted refresh and
  read at its immutable revision in Review. Use retained CI evidence only
  once the published owner has resolved the exact landing. A failed history
  read stays a failure and an unverified head yields no inferred cards.
- Keep `storyCompletionEndpoints` as the owner of Done, claim, mode, and
  landing rules. `doneCatalogRead` can name the published Done records and
  their blobs, but lacks the historical attribution and exact landing
  evidence. `publishedStoryHistory` already reuses immutable Git reads.
  Extend that owner to share the expensive profile-change read across the
  cards query. Use the existing `mapPool` if completion recovery still
  benefits from bounded concurrency. Reuse `OutstandingReads.waitFor`,
  which already serves shared Git target fetches, to share concurrent card
  readers' history work with independent cancellation.
- Use the established Recently done gap treatment for a project-level cue.
  Reuse its cards page state and publication sequencing. An open transport
  with no cards answer leaves the GET recovery path active. Repeated ticks
  for the same displayed publication share the pending read, which can be
  longer than the polling interval. A fresh valid stream answer, including
  an empty set, can take over recurring reads.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Extend the existing typed backend and mounted browser proofs. Keep Git
  history real, use the configured MakeMe convention, and exercise the
  visible failure with default timeouts and the existing fake polling clock.

## Decisive premises

| Consuming operation | Observation and result |
| --- | --- |
| Project card selection under the current read limit | On 3 December 2026 the deployed same-origin GET returned the abort 503 after 29.5–30.1 s on all measured builds. See plan 951, slices 1 and 4 at `2e246888d`. On 4 December, a cold process at `2f9dea3ac` invoked the real `readFollowUps` and `followUpAnswer` against a 135 MiB copy-on-write ledger snapshot and a private mirror of the machine's Review repository. It supplied the already verified Board pin `2f9dea3ac` at the refresh boundary and used Git without lazy fetching. Validation took 691 ms for 2,111 landings and 170 candidate identities. The 30-second abort reproduced at 30,003 ms even with verification supplied. The same read for an absent project returned `{cards: []}` in under 1 ms after validation with verification set to throw if called. |
| Cost and proposed reuse in the large cards read | The serial trace completed 46 Done tree probes before abort. Git spent 11.051 s in 90 profile pickaxe commands, 9.396 s in 186 author walks and 1.527 s in 46 Done-addition lookups. Other Git commands together spent about 2.2 s. Sharing the history reader and using eight workers still timed out at 30,002 ms. One `git log --full-history --no-ext-diff --no-renames --format=%x00%H --unified=0 -p <pin> -- .planning/agents` read 5,432 revisions and 2.14 MB in 167 ms. A private replay sharing that profile history, limiting each earlier read to its reachable changes and using eight workers answered 170 cards in 21,377 ms, including 637 ms to read and validate the ledger. The unmodified resolver with a scratch 150-second deadline returned the same 170 cards at 118,770 ms. Both full serialized answers had SHA-256 `ffaee380dcd723e8600e1426c331f8a902d5b006556b0a2e48fab31ef9f2bcdc`. These timings measure one reader with the verified pin supplied; slice 3 records that this result did not hold at current trunk. Slices 5 and 6 own the HTTP and Board opening budgets. |
| Overlapping readers require shared work | On the same retained snapshot, two simultaneous calls to the optimized scratch resolver in one Node process independently walked the same pin and both aborted at 30,003–30,004 ms. At `2f9dea3ac`, `caffeinate -s -i npm run --silent test:dashboard:backend -- fake-gh-in-process.spec.ts published-story-history-semantics.spec.ts` passed all nine cases. The outstanding-read case joined two waiters to one held read, observed it survive the first departure, and saw the last departure abort it. The history cases exercised mutable refs, aborts and shallow history. Slice 6 reuses that wait contract around the published completion lookup and applies each reader's own ledger to the result. |
| Preserved exact landing selection and stream admission | At `2f9dea3ac`, the focused backend command in Local verification ran its three follow-up read and stream specs with seven passing cases. The reader selects the completion at the verified pin, ignores a different revision for the same identity, supplies retained detail, and retries when Review cannot verify trunk. The stream sends revision and session notices during a held snapshot. The separate held-read update overlap remains owned by plan 954. |
| Failure and recovery can be observed in Recently done | At `2f9dea3ac`, the two mounted browser specs in Local verification ran six passing cases. Their controlled GET rejection preserves a visible prior card today. Inspection from `readCards` through `ciFollowUpPage` to `RecentlyDone` shows the rejection handler discards that error and both EventSource opening and another polling tick can invalidate a pending GET. Slice 1 extends the same mounted trigger with a cue assertion and a GET that takes more than one tick while the stream opens without cards. |

## Slices

### 1. Recently done shows when follow-up evidence is unavailable

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: a project's cards GET fails before the stream supplies a cards
snapshot or after the page has confirmed cards. The section shows a concise
failure cue with existing cards still visible. Accepted success clears the
cue, including a successful empty answer. A stale result after a newer
answer or a project change cannot show or clear a cue for the current read.
Let a slow GET settle across polling ticks for its publication. Reuse the
current retry pace and stop fallback polling after a valid stream cards
answer.

Proof: the mounted Recently done stream and publication specs observe an
opening GET rejection with the stream open and still awaiting cards, a
failed fallback refresh with confirmed cards, and a subsequent accepted
answer clearing the cue. Hold the opening read past a tick so the failure
still reaches Recently done. Existing cases guard quiet confirmed streams,
retention across a gap, and stale publication ordering. The new failure
assertion distinguishes the existing ignored rejection.

Result: Recently done renders `ciFollowUpCardsUnreadable` inside
`RecentlyDoneReadGaps` from the per-project `failed` card state. The stream's
`opened` event is gone, so only a cards answer takes over reads, and a pending
GET is shared by ticks for its publication. The mounted stream spec observes
the held opening failure, failed fallback refreshes with confirmed cards, and
clearing by a card answer and by `{cards: []}`. The full frontend suite passed.
Learning: a fake-timer mount that delivers a stream notice needs one frame
before advancing time, as `session-state-pace-followed-attempt.spec.ts` now does.

### 2. Read published profile changes once at a pin

Type: Structure
Status: done
Estimate: 10–15 active minutes

Structure: extend the shared published history reader with one bulk read of
execution-profile changes for a complete reachable graph. It serves the
profile-path queries needed by slice 3. Keep historical queries constrained
to their own reachable commits, preserve the current Git matching semantics
and existing capability for shallow or unreadable history, and reuse the
existing claim validation. Isolation follows repository, pin, and request
lifetime. Place patch parsing with the profile history read.

Proof: in the published-story-history specs, compare profile paths with the
existing Git query at both the shared pin and an earlier completion with
other branch history. Include removed profiles and a merge case. Exercise
existing shallow history and exact completion and landing proofs so the
reuse cannot substitute a later or foreign claim.

Result: `publishedProfileHistory.ts` owns profile reads. Its
`profilePathsWithin(pin, head, directory, identity)` parses one `git log -p`
at a full-ID pin and filters by each head's own `rev-list`. A head the pin
does not reach, a shallow graph or a non-full ID keeps the `-G` query.
`published-profile-history.spec.ts` compares it with `git log -G` at the pin
and at an earlier completion, including a removed profile, a merge and the
exact completion and landing fixture. Learning for slice 3: the bulk read
keeps Git's rename detection, unlike the 167 ms premise command with
`--no-renames`, so the replay must time it. Dropping rename detection would
change renamed-profile matching and needs a decision.

### 3. Project cards share one published history reader

Type: Structure
Status: done
Estimate: 10–15 active minutes

Structure: the project cards entry verifies trunk once and resolves every
candidate through `storyCompletionEndpoints` with one request-shared
published history at the verified full-ID pin, using the slice 2 profile
read and `mapPool` with eight workers. A project with zero candidates
returns success before Git verification. A read that cannot resolve the
needed history keeps the existing failure contract. Detail retains its exact
revision lookup.

Proof: exercise the backend owner's project cards entry with several Done
identities and older retained revisions. Observe the selected cards, no Git
verification for the candidate-free case, preserved bytes, and a failed
answer when required published evidence is unreadable. Run the existing
retained-detail, stream and browser-to-cards proofs.

Result: `publishedStoriesReader` in `storyPublishedEndpoints.ts` resolves the
verified target once and shares `publishedStoryHistory(call, pin)`, whose
`storyProfilePaths` uses the pin's profile read; histories without a pin keep
`-G`. `landed-ci-follow-up-project-cards.spec.ts` observes the selected cards
over older retained revisions, unchanged ledger bytes, an unreadable-history
failure and a candidate-free answer with a refresh that throws on access.

Reassessment (4 December 2026): at current trunk `a040dfaed` with 170
candidates, a fresh ledger copy and load 12.6, the cold replay of this
slice's reader aborted at 31,342 ms (ledger 1,330 ms). The fcdb333 control
answered 170 cards in 283,842 ms at load 18.4. A 28 November Review pin with
127 cards answered in 24,099 ms, identical to its control. The plan's 21 s
premise therefore does not hold at current trunk. In that earlier trace,
2,322 `merge-base --is-ancestor` processes took 43.3 s of cumulative Git
time, `rev-list` 15.1 s and `cat-file` 15.0 s; `git ls-remote` verification
took 677 ms. The developer chose to add speed-up slices before the timed
answer, so the timing moved to slice 5.

### 4. Answer published ancestry from shared reachable history

Type: Structure
Status: done
Estimate: 10–15 active minutes

Structure: within one request-shared published history, answer ancestry
questions for a head from that head's shared reachable set instead of one
`merge-base --is-ancestor` process per pair. Keep the existing answers for
shallow or unreadable history, mutable refs and failed reads, and keep
callers' completion, claim and landing rules unchanged. If the replay in
this slice still leaves the cards read near the limit, apply the same
sharing to the next measured cost (author walks or profile blob reads)
within this slice's time, or return the remaining cost for slice 5.

Proof: in the published-story-history specs, compare shared ancestry
answers with `git merge-base --is-ancestor` on real history, including
merges, other-branch commits and a shallow graph. Run the slice 3 backend
proofs. Rerun the slice 3 cold replay at current trunk and record the Git
process split.

Result: `sharedReachableHistory.ts` loads one parent graph per request with
`rev-list --topo-order --parents --format=%ae --stdin`, excluding heads
already loaded, and answers full-ID ancestry and author walks from it;
shallow graphs, mutable refs and aborted calls keep `merge-base` and
`rev-list --author`. `published-story-history.spec.ts` compares every pair
and head with Git on complete and shallow graphs. The cold replay at
`e6e0399a4` with 170 candidates answered 170 cards in 17,224 ms at load
8.3; `merge-base` fell from 2,322 processes to 2 and `rev-list` to 503 /
13.3 s. Remaining costs: 170 `log -1 --diff-filter=A` Done-addition lookups
(27.7 s cumulative) and `cat-file` (1,076 / 14.9 s).

### 5. The complete project cards read answers within the read limit

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: an opening Recently done GET for the long ledger returns the exact
matching cards within 30 seconds at current trunk.

Proof: time one cold same-origin GET from the isolated preview, or a cold
replay of the real reader with verification timed separately, on this
slice's revision with a copy of the current ledger and Review data fetched to
current trunk from the local repository. Read-only `git ls-remote` against
origin is allowed for verification. Compare exact cards with the fcdb333
resolver on the same pin using a longer deadline only for that control.
Record revision and fixture size, load, status, card count, elapsed time,
and the split between verification and Git history. A failed deadline or
different cards leaves the slice open. Slice 6 handles the observed
contention on a Board opening between this GET and the stream lookup.

Result (4 December 2026): a cold replay of the real reader at `6600890`,
pin `efa616319` (current origin/main, not shallow), with a 141.8 MB ledger
copy of 2,118 landings and 170 candidates, answered 200 with 170 cards in
12,986 ms at load 2.2 (ledger 697 ms, Git history 12,289 ms). A separate
`git ls-remote` verification took 711 ms. The `fcdb333` control answered
the same pin in 113,043 ms; both serialized answers are byte-identical
(SHA-256 `03ff53c28958a5486f3144a49724cf1391e076325551dda1c6efcb319d669794`).
The mounted server's HTTP and refresh overhead stays unmeasured until
slice 6's Board-opening replay.

### 6. Opening the Board shares the cards lookup with its stream

Type: Behavior
Status: done
Estimate: 10–15 active minutes

Behavior: when opening the Board starts a cards GET and a stream snapshot with the same candidate identities
at one verified project pin, the
readers share the in-flight published completion lookup. Bind sharing to the
mounted reader and the verified repository, pin and identities. Use each
request's own retained ledger to render its cards. Leaving one request
allows the other to finish within its deadline, and a failed lookup is
retryable. Stream updates still follow their opening snapshot.

Proof: hold the shared lookup at the backend boundary while the GET and
opted-in stream overlap. Observe one history lookup and verify that both
callers can get their own answers, including a changed retained outcome
with the same published identities. Exercise one waiter leaving with the
other still waiting. Replay a cold normal Board opening against the isolated
preview and large ledger used in slice 5. Record both answer times and
whether the visible Done story displays its card. A deadline hit or a
different card set leaves this slice open.

Result: `sharedCompletionLookups.ts` joins readers on one mounted refresh to
one `OutstandingReads` lookup keyed by project, Review repository, pin and
sorted identities; each reader applies its own ledger.
`landed-ci-follow-up-shared-lookup.spec.ts` observes one held lookup serving
both readers with a changed retained outcome, survival after one departure
and a fresh lookup after failure. A cold replay at `efa616319` drove
`answerCiFollowUp` and `CiFollowUpChanges.subscribe` together on one refresh
with verification stubbed: one history lookup, both answers 170 cards at
10,625 ms (load about 3), byte-identical to slice 5, and
`SEED-329#guard-scheduled-test-makeme-selection` shows its card in both.
The HTTP and mounted refresh overhead is unmeasured; `ls-remote` took 711 ms
in slice 5. A lookup now finishes every identity before a reader fails for
an unavailable one.

## Execution complete

Product advice: the cards read now answers 170 cards in about 13 s at
current trunk (cold replay, load 2) and 17 s at load 8–10, about twice inside
the 30-second limit. Cost still grows with Done identities, chiefly 170
`log -1 --diff-filter=A` lookups and about 1,076 `cat-file` reads. Time the
deployed same-origin GET once after deployment; queue a headroom story (one
bulk Done-addition read at the pin) only if that margin is under about 2×.
Rename detection in the profile read needs no change: `.planning/agents`
history has no renames and the output is identical without it. Correction
[SEED-457#correct-stalled-cards-reads-and-history-reader-seams](../../seeds/SEED-457-dashboard-traffic-follow-ups.md#correct-stalled-cards-reads-and-history-reader-seams)
([plan 977](../977-correct-stalled-cards-reads-and-history-reader-seams/PLAN.md))
bounds the page's cards read, which slice 1 left able to stall without a cue,
and removes the test-only history and lookup seams.

## Story obligations

### G1. Cue scope across a project change
Reported: slice 1 — "No mounted case covers a project change; each project keeping its own state is what covers it."
Story clause: "Recently done shows a project-scoped failure for the latest unresolved cards GET."
Disposition: proved by slice 1: `dashboard/src/ciFollowUpPage.tsx` `forProject` keeps one card state, read sequence and failure per project, so another project's read cannot set or clear this project's cue; `recently-done-ci-follow-up-stream-mount.spec.ts` "a card read started before the stream holds cannot overwrite a live card" observes stale-read rejection within a project.

## Local verification

Use an awake Mac on AC for long local gates under `caffeinate -s -i` as
required by [AGENTS.md](../../../AGENTS.md). Run the affected proof for each
slice and follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

- `npm run --silent lint -- --authored` and
  `caffeinate -s -i npm run --silent typecheck:dashboard` for the changed
  typed seams and their importers.
- `caffeinate -s -i npm run --silent test:dashboard:frontend -- recently-done-ci-follow-up-publication.spec.ts recently-done-ci-follow-up-stream-mount.spec.ts`
- `caffeinate -s -i npm run --silent test:dashboard:backend -- published-story-history.spec.ts published-story-history-semantics.spec.ts ci-comparison-history-integration.spec.ts ci-comparison-published-endpoints.spec.ts story-review-completed-merge-side.spec.ts`
- `caffeinate -s -i npm run --silent test:dashboard:backend -- landed-ci-follow-up-reading.spec.ts landed-ci-follow-up-checkout-gone.spec.ts authenticated-read-revision-stream-ci-follow-ups.spec.ts`
- `caffeinate -s -i npm run --silent test:e2e -- recently-done-ci-automatic-repeat.spec.ts`
  for the existing browser-to-cards route. Use the isolated production-shaped
  replay above for the latency check, keeping machine evidence out of Git
  and wall-clock assertions out of CI.

## Readiness review

Slice-plan refinement separated the single-request improvement from the
measured overlap on Board opening. The former yields a usable GET and its
exact-card proof. The latter owns the interim contention, shared
cancellation, and the whole-opening proof. The failure cue has its own
rendered proof loop, and the bulk Git read prepares the following
single-request Behavior. The six slices use the same published evidence
rule. No slice-specific concern remains after the replay and proof mapping.
