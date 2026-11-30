# Keep combined session comparisons faithful to history

**Identity:** SEED-418#order-combined-sessions-by-history

**Source:** [Keep combined session comparisons faithful to history](../../seeds/SEED-418-review-published-session-changes.md#order-combined-sessions-by-history),
a retrospective correction of Review the combined changes of selected
sessions, recoverable at
`e8178b25d146bd858464579537adaa5d59edb72d:.planning/seeds/SEED-418-review-published-session-changes.md#review-selected-sessions-together`
with its plan at
`e8178b25d146bd858464579537adaa5d59edb72d:.planning/slice-plans/915-review-selected-sessions-together/PLAN.md`.

## Goal and scope

Intent reviewers see the net changes of the selected session ranges, even
when close order differs from Git history. The comparison identifies the
chosen session that has no published record or needs changes left out of
the selection. Apply the source story's exact-query and wording corrections.

Preserve adjacent and gapped combinations, the scope's display order, the
shared-checkout cue, refresh and narrowing, Proof's recorded runs, and the
second-machine review. Single-session reads retain their range choice and
wording. Recovering expired records, changing range publication or
attribution, and redesigning the picker are outside this correction.

## Provenance and current findings

Plan 915 was delivered in `3955741f5`, `c2ad6416e`, `1d536ea3f`,
`310866e23`, `acb2fd06e` and `e123d72a6` on base `1d8c6d6b8`.
Its combination decision applies whole sessions by `closedAt` and each
session's ranges in recorded order. Its mounted picker decision calls for
explaining the specific session whose record is absent.

1. [The current combination](../../../dashboard/server/publishedSessionsCombined.ts)
   can pick a base that already contains an earlier chosen range. That
   range disappears from the diff. Grouping all of A's ranges before B's
   also makes A's second range conflict when it needs B's chosen change.
2. [Review scope](../../../dashboard/src/useStorySessionScope.ts) uses the
   same generic unavailable message for a combined choice with a known
   unpublished session and a choice of that session alone.
3. [The review adapter](../../../dashboard/server/storyReviewRequest.ts)
   admits `run` with `together`. [The handler](../../../dashboard/server/storyReview.ts)
   drops the range selection on the combined path.
4. [Unavailable published reads](../../../dashboard/server/publishedSessionReview.ts)
   use single-session wording for combined commit and change failures.

## Current decisions

- Reuse the combined review's range replay and its `restatedPoint` merge
  semantics. Flatten the chosen records to their original pairs with their
  owning UUIDs and order the ranges by full candidate ancestry. Sorting one
  key per session cannot interleave ranges. A direct diff through the final
  candidate would include skipped work. Adding a publication ordinal would
  need writer changes and would leave existing records without order.
- Use the existing [Git ancestry operation](../../../dashboard/server/gitRunner.ts)
  with the bounded, no-fetch [retained Git call](../../../dashboard/server/retainedReviewPair.ts).
  Full ancestry includes second parents. If available evidence cannot
  establish the order, use the existing unavailable comparison path so the
  reviewer sees the gap. A checked negative ancestry answer differs from an
  unreadable Git object. Keep request cancellation and file refusal behavior.
- Replay from the first ordered range's base. Report conflicts under that
  step's owning UUID, offering each selected session once in order of first
  contribution. Keep the latest close time as comparison metadata and the
  scope's existing labels. Recompute the same baseline and tree for diff,
  file text, and follow-up admission.
- At the review adapter, allow a range selector for a single published
  session. A combined subject already selects all recorded ranges. Reuse
  the exact-query boundary for requests supplying both selectors.
- In Intent, the existing selected scope and its `SessionScope.label`
  supply the name of a known unpublished member. Keep one unavailable
  combined answer and the existing picker as the recovery. Git availability
  and restatement conflicts remain distinct from that missing-record case.

[ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
places published facts in Git.
[ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution)
supports reusing the existing session, range, and review contracts.

Follow [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
by reading the retained objects of the existing pinned view.
[Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
keeps explanations in Review details with the selected scope intact.
[Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
guide the new cases through existing entries and retrying observations.
[Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
keeps the Git and mounted cases in their current groups and the cross-machine
journey in E2E.

## Decisive premises

Observed in the preparation workspace on 1 December 2026 at `8415ca2bc`,
with Node 24.21.0 and Git 2.50.1 (Apple Git-155).

| Consumer and premise | Observation and result |
| --- | --- |
| 1. Reversed close times reach the same real Git review and admission path as the planned cases. | Scratch repository created with `commitDeclaredRevision` and MakeMe session records. The typed `storyReview` at the record pin returned only `b.txt` from B's base. `reviewedFileDiff` for `a.txt` on the expected pair refused with 409. |
| 1. Interleaved ranges need ordering across sessions. | In the same probe, A1 adds `a.txt`, B2 adds `b.txt`, A3 edits `b.txt`. The existing handler called the combined choice inseparable, naming A. Replaying via production `restatedPoint` and `changedFrom` in A1, B2, A3 order yielded `a.txt` and A3's final `b.txt` with no conflicts. A skipped commit's file stayed out. |
| 1. Branch records require full ancestry. | [Story Branch wrap-up proof](../../../Distribution/tests/skills/dough-story-wrap-up/story-branch-session-record.test.mjs) retains original branch pairs. At the pin, `git merge-base --is-ancestor faddac224a 4200310147` exited 0 and the reverse exited 1 for two published sessions of the same story. `git rev-list --first-parent HEAD` omitted `faddac224a`. The scratch handler similarly dropped a merged branch's `side.txt` when the later follow-up closed first. Replaying the original branch pair first yielded both `side.txt` and `later.txt`. A graph scan at the pin found no incomparable candidates across distinct current sessions of the same story, and the scratch `checkAncestry` returned false both ways for deliberately disconnected candidates while a missing commit rejected. |
| 2. The redundant selector is currently ignored. | The real adapter admitted a URL with `published`, `together`, and `run=0` in the scratch observation. The typed handler answered the combined comparison. |
| 3. Combined Git failures reach the single-session explanation. | The scratch typed review with a selected candidate absent from the fixture returned `landing-unavailable` with “This session's published changes could not be read.” |
| 4. The failure and recovery are reachable from the mounted picker. | Temporarily extending the runs spec's locally known refinement case selected both scopes. Review details said “This session published no comparison” without the refinement label, and no session comparison was requested. The existing single-session case and focused mounted suite passed. The scratch change was removed. |

The existing backend selectors for combined Git review and the request
adapter passed 8 tests. The mounted session comparison selectors passed 18
tests. Both second-machine cases in `e2e/intent/intent-session-scope.spec.ts`
passed. The existing combined Git fixture uses November 1–2 close times and
passes `new Date()` at the read boundary. The first date rolls out of the
30-day window as this plan is prepared. Use close times relative to the
fixture's read clock so Git cases keep testing the intended records.

## Ordered slices

### 1. Chosen ranges are applied in Git ancestry order

Type: Behavior
Status: done
Estimate: 15 active minutes

A reviewer chooses two sessions whose order of landing and close differs.
The comparison starts at the earliest selected range's base and lists the
net changes of both sessions. The file reader admits the returned pair and
refuses a constituent pair used as the combination. This holds for a
merged branch followed by a trunk range and for A1, B2, A3 with A3 using
B2's change. A range that truly needs work outside the choice names its
owning session and offers each chosen session once.

Proof: real Git through the typed review and diff boundaries in
`dashboard/backend-tests/review/published-session-combined.spec.ts`.
Use reversed closes with a merge parent and distinct changed files, plus
interleaved ranges whose shared path requires the right order. Reverse the
close times for the existing skipped-work conflict case. Assert earliest
baseline, final contents, excluded files, admitted pair and conflict
ownership. Exercise the existing combined follow-up admission and the
second-machine E2E journey at the local gate.

Delivered proof: the focused backend command passed 63 tests in 10 files
after refactoring, with typecheck. The ancestry cases live in
`published-session-combined-history-order.spec.ts`, sharing the combined
reader in `backend-tests/support/combinedSessionsCase.ts`. The 409
constituent-pair case passed before the change too, so it guards rather
than distinguishes. An order that history cannot establish takes the
existing `missing: "objects"` path; Slice 3 owns that wording.

### 2. A combined read refuses a range choice

Type: Behavior
Status: done
Estimate: 6 active minutes

A request naming several published sessions and `run` receives a 400 at
query admission. Requests for all selected ranges or an individual
session's selected range still parse.

Proof: exercise `storyReviewRequest` in
`dashboard/backend-tests/review/story-review-file-request.spec.ts` with an
otherwise valid combined subject and a valid `run` selector. Keep the valid
combined reads and individual range assertions.

Delivered proof: the adapter reads `run` only without `together`, so the
existing exact-query boundary refuses both. The spec's own test failed
with the adapter change reverted; the focused backend command passed 64
tests in 10 files with typecheck. No frontend caller sends `run` with
`together`.

### 3. An unreadable combined comparison speaks of the chosen sessions

Type: Behavior
Status: done
Estimate: 8 active minutes

A combined comparison whose retained Git objects or changes cannot be read
explains that the chosen sessions' comparison is unavailable. A single
session's equivalent failure retains its wording.

Proof: exercise the published read with a missing candidate in
`published-session-combined.spec.ts`. Verify the combined explanation
through `storyReview` and preserve the individual failure behavior and
project-wide repository explanation. Select the existing range and
single-session proof at the local gate.

Delivered proof: `unreadPublishedChanges` takes a closed subject,
`"session"` or `"chosen sessions"`. The new combined case at
`published-session-combined.spec.ts:153` failed with the combined call
site reverted; single-session wording at `published-session-review.spec.ts:66`
still passes. The focused backend command passed 65 tests in 10 files with
typecheck. The repository explanation's text is unchanged and no test
asserts it.

### 4. A combined choice names the session without a published record

Type: Behavior
Status: done
Estimate: 10 active minutes

A reviewer chooses a published execution and a known local refinement
without a published record. Review details name the refinement with its
scope label. Both remain chosen until the user narrows to the execution,
which reads its own comparison.

Proof: extend the local refinement scenario in
`dashboard/frontend-tests/intent/intent-story-compare-session-runs.spec.ts`
at the existing mounted Intent entry with its data builders and review
substitute. Observe the combined label, no combined review request, and
recovery to the published execution. Keep the existing single-session
explanation check.

Delivered proof: `useStorySessionScope` names the first chosen member
without a published record through `unpublishedAmongExplanation`, which
shares its consequence clause with `inseparableExplanation`. The new
combined assertion failed with the hook change reverted; the mounted
session comparison specs passed 18 tests with typecheck.

Local gate on the full candidate after Slice 4: backend 65 tests in 10
files, mounted frontend 18 tests in 3 files, and both
`e2e/intent/intent-session-scope.spec.ts` cases passed (proof record
outcome `expected`).

## Execution complete

Product advice: no change. The four corrections deliver the story's
examples without changing its direction; the queued recovery of expired
session reviews remains the next related work.

## Slice review

Refinement split the HTTP selector and Git wording outcomes because each
has an independent entry and proof. Ordering, file admission, and conflict
ownership exercise the same ordered range replay. The mounted scenario
uses the existing runs spec and scope hook, so no reorganization of the
250-line combined mounted spec, backend support file, or comparison
component is needed. No remaining slice concern surfaced in this review.

## Story obligations

### G1. Combined change-listing failure wording is not separately observed
Reported: slice 3 — "The combined \"changes\" failure (\"The chosen sessions' published changes could not be read.\") uses the same parameter, but no test covers it."
Story clause: "Unavailable combined Git reads speak of the chosen sessions."
Disposition: proved by slice 3: both combined failure returns in `publishedSessionsCombined.ts` pass the same `"chosen sessions"` subject into the one `unreadPublishedChanges` mapping; the objects case at `published-session-combined.spec.ts:153` observes that mapping, and no other path produces the combined changes failure.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into any delegation or repair. Use MakeMe where selected.
For browser work, the mounted runs spec selects MakeMe only, and the
cross-machine E2E spec selects MakeMe and page objects. A delegated
focused command starts with `npm run --silent lint -- --authored &&`.
Keep default test timeouts. Run long commands on a fully awake Mac on AC
under `caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md).

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:backend -- 'backend-tests/(review/(published-session-.*|story-review-file-request)|launches/agent-launch-follow-up-file-admission)\.spec\.ts$'
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/intent/intent-story-compare-session.*\.spec\.ts$' --reporter=dot
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-session-scope.spec.ts
```

Run `npm run typecheck:dashboard`. Trace actual changed consumers
including the file diff, revision file text, and file follow-up adapters
before accepting proof. Apply post-change refactoring before publication.

| Promise | Owner | Observation |
| --- | --- | --- |
| Ancestry including merges, gaps, and interleaving | 1 | Real Git combined baseline, file list and diff |
| File admission and genuine conflict ownership | 1 | Matching pair admitted, constituent pair refused, conflicting session and narrowing actions, combined file follow-up |
| Published review on another machine | 1 | E2E read, file diff, and reselect after reload without launch history |
| Exact combined read shape | 2 | 400 with both selectors, valid combined and individual requests |
| Combined and individual read failure wording | 3 | Backend review answers |
| Named unpublished member and recovery | 4 | Mounted selection, Review details, and subsequent single-session read |
| Choice across Refresh, recorded runs in Proof | 4 | Existing mounted combined sessions and evidence specs |
