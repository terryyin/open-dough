# Keep combined session comparisons faithful to history

**Identity:** SEED-418#order-combined-sessions-by-history

**Source:** [Keep combined session comparisons faithful to history](../../seeds/SEED-418-review-published-session-changes.md#order-combined-sessions-by-history),
a retrospective correction of Review the combined changes of selected
sessions, recoverable at
`e8178b25d146bd858464579537adaa5d59edb72d:.planning/seeds/SEED-418-review-published-session-changes.md#review-selected-sessions-together`
with its plan at
`e8178b25d146bd858464579537adaa5d59edb72d:.planning/slice-plans/915-review-selected-sessions-together/PLAN.md`.

## Provenance

The reviewed execution delivered plan 915 in commits `3955741f5`,
`c2ad6416e`, `1d536ea3f`, `310866e23`, `acb2fd06e` and `e123d72a6` on base
`1d8c6d6b8`. Its approved decision ordered chosen sessions by `closedAt`
and their ranges in recorded order; every fixture closed sessions in landing
order.

## Current findings

1. **A combination drops a session's changes when close order differs from
   landing order.** `combination()` in
   [`publishedSessionsCombined.ts`](../../../dashboard/server/publishedSessionsCombined.ts)
   starts from the first closed session's first range. When session B's range
   landed after session A's but B closed first, B's base already holds A's
   changes, A's range merges as a no-op, and A's files vanish with no
   conflict. Observed on 30 November 2026 in a scratch repository with
   `git version 2.50.1 (Apple Git-155)`: base → A edits `f` → B edits `g`;
   `git merge-tree --write-tree --merge-base=<base> <B> <A>` exited 0 and
   `git diff --name-only <A> <tree>` listed only `g`. Interleaved ranges
   (A r1, B r2, A r3) fail the same way, and the inseparable answer can name
   the wrong session.
2. **A combined choice holding a session without a published record does not
   say which session.** [`useStorySessionScope.ts`](../../../dashboard/src/useStorySessionScope.ts)
   shows the single-session "This session published no comparison." for the
   whole combination; plan 915's Picker decision asked for the explanation
   "for that session". No mounted case covers it.
3. **A combined read admits an ignored `run`.**
   [`storyReviewRequest.ts`](../../../dashboard/server/storyReviewRequest.ts)
   admits `run` beside `together`, and
   [`storyReview.ts`](../../../dashboard/server/storyReview.ts) drops it on
   the combined path, loosening the exact-query rule.
4. **Combined read failures use single-session wording.**
   `unreadPublishedChanges` in
   [`publishedSessionReview.ts`](../../../dashboard/server/publishedSessionReview.ts)
   says "This session's published commits…" for several chosen sessions.

## Preserved promises and constraints

Every example of the reviewed story keeps its behavior and proof: adjacent
and gapped combinations, the inseparable explanation naming a session as the
Review scope names it with each chosen session offered, refresh and
narrowing, Proof listing each chosen range, and the second-machine journey.
A single chosen session keeps today's per-range answer, run switch and
wording. File admission stays on the recomputed combination.

## Current decisions

- **History order.** Replace plan 915's `closedAt` ordering: collect every
  chosen range with its session and order the ranges by Git ancestry of their
  candidates (published candidates are accepted trunk revisions), then apply
  the unchanged combination rule from the earliest range's base. The
  inseparable answer names the session owning the conflicting range, and its
  `sessions` list follows the same order. File admission recomputes the same
  ordering.
- **One explanation owner.** A combined choice's missing record is named
  through the session's scope label, as `inseparableSessionsOf` in
  [`IntentInseparableSessions.tsx`](../../../dashboard/src/IntentInseparableSessions.tsx)
  names the inseparable session.
- Tests follow the [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  backend cases on real Git fixtures, mounted cases through the existing
  Intent page objects, query admission at the HTTP adapter layer
  (`story-review-file-request.spec.ts`).

## Decisive premises

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: close order can differ from landing order and Git alone shows the loss. | The scratch observation under finding 1. |
| Slice 1: the recorded candidates of chosen ranges are ordered by ancestry. | Unverified remainder: before relying on it, confirm on the backend fixture that `git merge-base --is-ancestor` orders the chosen candidates, and return a false premise if two chosen candidates are unrelated. |

## Ordered slices

### 1. Chosen ranges are applied in history order

Type: Behavior
Status: planned
Estimate: 14 active minutes

Pre-condition: an execution and a fix session are published, the fix's range
landed after the execution's, and the fix closed first. Trigger: a review
request names both. Result: the combined comparison lists both sessions'
files from the execution's base; a file read of that pair is admitted; an
interleaved choice (A r1, B r2, A r3) keeps every range's changes; an
inseparable answer names the session owning the conflicting range.

Proof: new cases in `dashboard/backend-tests/review/published-session-combined.spec.ts`
with close times reversed and with interleaved ranges.

### 2. Combined reads refuse a range choice and word failures for several sessions

Type: Behavior
Status: planned
Estimate: 10 active minutes

Pre-condition: a combined review request. Trigger: it also names `run`, or a
chosen session's commits are missing. Result: the request is refused as
malformed; a missing-commit answer speaks of the chosen sessions.

Proof: adapter case in `dashboard/backend-tests/review/story-review-file-request.spec.ts`
(or the review request's adapter spec) and a backend case in
`published-session-combined.spec.ts`.

### 3. A combined choice names the session without a published record

Type: Behavior
Status: planned
Estimate: 12 active minutes

Pre-condition: Intent shows a Done story with a published execution and a
session without a published record. Trigger: the reviewer chooses both.
Result: the comparison explains that the named session published no
comparison; choosing one alone behaves as today.

Proof: mounted case in `dashboard/frontend-tests/intent/intent-story-compare-sessions.spec.ts`
through its page objects.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into any delegation or repair. Apply the selected MakeMe and
page-object conventions before test edits. A delegated focused command
starts with `npm run --silent lint -- --authored &&`. Keep default test
timeouts. Run long commands on a fully awake Mac on AC under
`caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md).

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:backend -- 'backend-tests/(review/(published-session-.*|story-review-file-request)|launches/agent-launch-follow-up-file-admission)\.spec\.ts$'
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/intent/intent-story-compare-session.*\.spec\.ts$' --reporter=dot
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-session-scope.spec.ts
```

Run `npm run typecheck:dashboard`. `dashboard/frontend-tests/intent/intent-story-compare-sessions.spec.ts`,
`dashboard/backend-tests/support/publishedSessionCase.ts` and
`dashboard/src/IntentStoryComparison.tsx` sit at the 250-line limit:
reorganize by responsibility before growing them. Re-run the consumer trace
for changed symbols. Apply post-change refactoring before publication.
Hosted CI runs the full groups.

| Finding | Owner | Observable proof |
| --- | --- | --- |
| 1. Close order differs from landing order | 1 | Backend reversed-close and interleaved cases |
| 3, 4. `run` admitted; single-session wording | 2 | Adapter refusal; backend missing-commit answer |
| 2. Unpublished session unnamed | 3 | Mounted combined choice with an unpublished session |
