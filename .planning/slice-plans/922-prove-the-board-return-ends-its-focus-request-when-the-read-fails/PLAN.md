# Prove the Board return ends its focus request when the read fails

**Identity:** SEED-416#prove-the-board-return-ends-its-focus-request-when-the-read-fails

**Source:** [Prove the Board return ends its focus request when the read fails](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#prove-the-board-return-ends-its-focus-request-when-the-read-fails),
a bounded retrospective correction of
Correct the Board return's focus request and proof
(`73d97e87:.planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md`)
(SEED-416#correct-the-board-return-focus-request-and-proof). That correction
ran under plan 921 (`b73d1dd7:.planning/slice-plans/921-correct-the-board-return-focus-request-and-proof/PLAN.md`)
in commits `d259f81b`, `3d7c61b8`, `2a9eccb3` and `b73d1dd7`. Its outcome
review found the gap below, which was rechecked against `b73d1dd7`.

## Goal and scope

A regression is caught when Back to Board's focus request outlives a failed
read. The case is a request raised while the first published read is in
flight, after which that read fails and a later recovery shows Review changes.

Out of scope: any product change, and any other Board return behavior.

## Current findings

1. **Low, test coverage (slice 1).** `useBackToBoard`
   ([BackToBoard.tsx](../../../dashboard/src/BackToBoard.tsx)) ends a raised
   request when `settledWithoutWork` becomes true
   (`returning && (!showsBoard || settledWithoutWork)`). Plan 921's new case
   presses Back to Board only after the read has already failed, so it covers
   the "raises none" branch alone. Removing `|| settledWithoutWork` left all
   26 tests of the focused readers passing (see Decisive premises). A
   regression there would bring back plan 921's defect for a press made while
   the first read is pending.

## Preserved promises and constraints

- Keep every promise of plan 921 and of SEED-416#return-to-the-board-without-view-switches.
  In particular, focus still lands on Review changes when the pending first
  read succeeds ("before published work is read" in
  `back-to-board-story-review.spec.ts`).
- Test rules: apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md)
  before test edits. Keep default timeouts and never use `test.slow()`
  ([AGENTS.md](../../../AGENTS.md)). Follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  and carry it by link into every delegation and repair. A delegated focused
  command starts with `npm run --silent lint -- --authored &&`.
- North Star: [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  Add no test-support helper: build the failing held read inside the spec.
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  applies: the case is mounted Vitest.
- `back-to-board-story-review.spec.ts` has 115 lines and stays at 250 or under.

## Current decisions

- Prove the case in the existing mounted spec, beside plan 921's failed-read
  case, reusing its recovery clock and `startSession` reader.

## Decisive premises

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: no current test distinguishes the end-on-settle branch. | On 1 December 2026 at `b73d1dd7`, a scratch edit changed the condition to `returning && !showsBoard`. The run was `npm run test:dashboard:frontend -- 'frontend-tests/(review/(back-to-board-[a-z-]+\|review-changes-(current-scope\|project-intent))\|navigation/development-intent-frame(-sessions)?\|intent/intent-(session-review-opening\|read-recovery[a-z-]*))\.spec\.ts$' --reporter=dot`, which passed 7 files and 26 tests. The scratch was reverted and the tree was clean afterwards. |
| Slice 1: the held first read can fail with a transient `ReadProblem`, and the new case discriminates. | On 1 December 2026 at `d572c4d7`, a scratch spec in `dashboard/frontend-tests/review/` mounted the Board frame with `initialSnapshot` a pending promise, pressed Back to Board by keyboard, then rejected it with `new ReadProblem("did not answer", undefined, "transient")`, focused Start session and advanced the recovery clock 16 seconds. Run as `env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR npm run test:dashboard:frontend -- 'frontend-tests/review/back-to-board-scratch-premise\.spec\.ts$' --reporter=dot`, it passed: Review changes showed and Start session kept focus. With the end condition scratched to `returning && !showsBoard`, the same run failed at `toHaveFocus` after Review changes showed. Both scratches were reverted and the tree was clean afterwards. Start session had to be visible before focusing it. |

## Ordered slices

### 1. A pending return whose read then fails keeps the developer's focus

Type: Behavior
Status: done
Estimate: 8 active minutes

Behavior: review is open at a `perspective=intent` address while the first
published read is pending. The developer presses **Back to Board**. The read
then fails and awaits transient recovery. The developer focuses Start session.
The recovery due 15 seconds later publishes the work, and Review changes
appears while Start session keeps focus.

Proof: add a mounted case to `back-to-board-story-review.spec.ts`. Show that it
fails when `|| settledWithoutWork` is removed from the end condition in
`useBackToBoard`, and passes without that scratch edit. Revert the scratch.
Then run:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/review/back-to-board-[a-z-]+\.spec\.ts$' --reporter=dot
```

Accepted proof (1 December 2026, on `bb1dc8e7` plus the slice's uncommitted
spec edit): the focused command above passed 5 of 5 tests. With line 31 of
`BackToBoard.tsx` scratched to `returning && !showsBoard`, only the new case
"Back to Board pressed before the published read fails…" failed, at
`toHaveFocus` after Review changes showed; the scratch was reverted. The
failed-read cases share in-spec `boardOnReviewAddress`, `unanswered` and
`chooseStartSession`; no test support was added. Refactor pass skipped: only
the subject spec changed and no existing representation of these helpers was
found.

## Proof ownership

| Promise or correction | Owner | Observable proof |
| --- | --- | --- |
| A request raised during a pending read ends when that read fails, so recovery does not take focus | 1 | New mounted case, shown to fail under the scratch mutation |
| Focus lands on Review changes when the pending read succeeds | 1 | Existing "before published work is read" case passes unchanged |

## Plan concerns

Slice-plan refinement was not needed: the plan has one Behavior slice with one
proof owner and no Structure. This review found no remaining slice-specific
concern.

## Local gate

Run the focused check above on a fully awake Mac on AC under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)). Apply post-change
refactoring before publication. Hosted CI runs the full groups.

## Execution complete

Product advice: no change. The correction adds mutation-proven protection for
the Board return's end-on-settle branch, in line with the near-future
direction on worthwhile intent protection; no queue priority changes.
