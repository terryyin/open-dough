# Correct the Board return's focus request and proof

**Identity:** SEED-416#correct-the-board-return-focus-request-and-proof

**Source:** [Correct the Board return's focus request and proof](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#correct-the-board-return-focus-request-and-proof),
a bounded retrospective correction of
Return to the Board without view switches (`7eb65c0ed:.planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md`)
(SEED-416#return-to-the-board-without-view-switches), executed under
plan 914 (`7eb65c0ed:.planning/slice-plans/914-return-to-the-board-without-view-switches/PLAN.md`) in commits
`f6037f41`, `f6ff7e47`, `df639e35`, `cfd07187`, `9e0ba2d0`, `2ccf0e80`,
`0e6d5931` and `4c2de4e2` (range `e2ee1a44..4c2de4e2`). The findings come from
that execution's outcome review. Each finding below was rechecked against
`4c2de4e2`.

## Goal and scope

A developer who presses **Back to Board** while published work cannot be read
keeps the keyboard where they put it when a later automatic check recovers.
The Board return's browser proof loses three weaknesses this execution
introduced: a shared fake coupled to one helper's window, a weakened phone
layout check, and a helper name that hides a round trip.

Excluded: the route test helpers use to reach Story Home (finding 3 below),
removing the Done-story precondition, moving keyboard focus anywhere new, and
any change to review content, Refresh or read counts.

## Current findings

1. **Medium, product (slice 1).** `useBackToBoard`
   ([BackToBoard.tsx](../../../dashboard/src/BackToBoard.tsx)) keeps
   `returning` until Review changes reports focus or the Board is left.
   [DashboardActions.tsx](../../../dashboard/src/DashboardActions.tsx) renders
   Review changes only while `work !== undefined`, and it focuses whenever
   `takesFocus` is true. After a failed initial published read, the request
   therefore stays open until a later recovery shows Review changes, which then
   takes the keyboard from wherever the developer is. Reproduced (see Decisive
   premises).
2. **Medium, test structure (slice 2).** `CommittedOrigin.actionsAsked`
   ([committedOrigin.ts](../../../dashboard/test-support/committedOrigin.ts),
   exposed through
   [storyCiComparisonFixture.ts](../../../dashboard/test-support/support/storyCiComparisonFixture.ts))
   imports `isDoneStoryPreconditionOpen` from
   [doneStoryPrecondition.ts](../../../dashboard/test-support/support/doneStoryPrecondition.ts),
   so the shared fake knows one helper's window. Its only readers,
   `e2e/intent/intent-ci-comparison-missing-run.spec.ts` and
   `e2e/intent/intent-ci-comparison-retry.spec.ts`, take deltas after the
   precondition has closed. The spec-local counters it replaced give the same
   deltas (observed). The read-side `isDoneStoryPreconditionRead` filters stay:
   they protect absolute counts.
3. **Dropped: Story Home helper route.** `openSelectedStoryHome`
   ([recentStoriesPage.ts](../../../dashboard/test-support/recentStoriesPage.ts))
   detours through Whole project. The proposed lighter route, Review changes
   then the files column's Home, also starts with Review changes. Plan 914's
   slice 3 observation found that this route reads the story review before
   Story Home, so a Done story's first answer is `initial-sync-required` and not
   its completion. That route therefore cannot replace the Done precondition
   while keeping its expected counts, and the premise that it lets finding 2's
   machinery go is false. Moving the remaining helper route touches about 20
   consumer files whose counts could shift, and there is no product defect.
   This correction leaves it alone.
4. **Low, proof fidelity (slice 3).** Slice 6 of plan 914 removed the 390px
   case in
   [development-intent-frame.spec.ts](../../../dashboard/frontend-tests/navigation/development-intent-frame.spec.ts).
   That case checked that review content starts below the banner and within the
   viewport, and that `readsWhole(explanation)` holds. The two-width
   replacement discards `showsUnconfiguredIntent`'s explanation and observes
   neither.
5. **Low, naming (slice 4).** `toggleOnBoard`
   ([intentCiStoryRecords.ts](../../../dashboard/test-support/intentCiStoryRecords.ts))
   returns to the Board, toggles the card, goes back to review and chooses CI
   status. Its eight spec callers read as if they stay on the Board.

## Preserved promises and constraints

- Keep every promise of the reviewed story. **Back to Board** returns to the
  current project's Board with the current selection, including one changed
  through Recent stories. Focus goes to **Review changes** after an explicit
  return, also after a direct review arrival whose first read is still
  pending (`back-to-board-story-review.spec.ts`, "before published work is
  read"). Browser history, bookmarks and retained follow-up stay as they are,
  and so does the phone-width use. A Done story's first file-browser read is
  its completion. Whole project still re-reads on a later revision
  (`intent-done-project-refresh`).
- Keep every existing expected read and ask count unchanged.
- Test rules: apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md)
  and, for browser tests,
  [`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md)
  before test edits. Keep default timeouts and never use `test.slow()`
  ([AGENTS.md](../../../AGENTS.md)). Follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  and carry it by link into every delegation and repair. A delegated focused
  command starts with `npm run --silent lint -- --authored &&`.
- North Star: [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support).
  Slice 2 only removes code from test support and adds no wrapper. Slice 1 changes the production
  hook's input, and its case mounts the configured Dashboard.
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  applies to slice 1's and slice 3's mounted cases.
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  the new focus case is mounted Vitest; slices 2 and 4 stay in `e2e/`.
- Every expected edit is under 250 lines: `BackToBoard.tsx` 55,
  `configuredDashboardContent.tsx` 165, `committedOrigin.ts` 249,
  `storyCiComparisonFixture.ts` 189, the two CI comparison specs 123 and 99,
  `development-intent-frame.spec.ts` 136, `back-to-board-story-review.spec.ts`
  84, `intentCiStoryRecords.ts` 207. The `toggleOnBoard` callers are
  `intent-project-visit-ci` 245, `intent-ci-status-story` 246,
  `intent-ci-proof-adapter` 230, `intent-ci-status-reads` 227,
  `intent-ci-proof-ancestor` 217, `intent-ci-status-story-gaps` 179,
  `intent-ci-status-wall-time` 174 and `intent-ci-proof-sources` 130. Slice 4
  picks a name that keeps the 245 and 246 line files at 250 or under after
  `npm run --silent format`.

## Current decisions

- **The return's focus request belongs to the read it waits for.** It stands
  while the published read is in flight. When that read settles without
  published work, which covers a failed or withheld initial read and the wait
  for transient or rate-limit recovery, the request ends. A Back to Board
  pressed after such a settlement makes no request. A later recovery shows
  Review changes without taking the keyboard. The rule is supplied to
  `useBackToBoard` from the read state that `ConfiguredDashboardContent`
  already holds (`work`, `reading`). A page-wide "user focused elsewhere"
  listener was considered and rejected: it adds a global listener and would
  also change the designed pending-read case. The settlement rule removes
  the long-lived window and leaves only the in-flight window that plan 914
  designed. With no Review changes to focus, the reviewed story's focus promise
  has nothing to land on, so this changes no product promise.
- The Done-story direct-address precondition stays as it is. No product route
  gives a Done story's completion as its first read except browser Back after
  a Board selection, per plan 914 slices 4 and 5. Its held and aborted Project
  Intent reads remain a test-only network state. The post-visit cache effect
  stays outside this correction's proof, as in plan 914.
- Do not merge the four `isDoneStoryPreconditionRead` request filters behind
  a new seam. The North Star allows test support only to shrink, and the review
  named no defect in them.
- Execute on a checkout containing this story's commits. Trunk commits
  `62fa9d07`, `06f1be25` and `6ae3e55e` rework
  `configuredDashboardContent.tsx`, the composition slice 1 edits, after the
  premises' revision. None of them changes `BackToBoard.tsx`,
  `DashboardActions.tsx`'s `work !== undefined` gate, or the files slices 2
  to 4 edit. Slice 1 runs its new case red before the fix on the executing
  checkout, which re-observes the symptom.

## Decisive premises

Observed on 1 December 2026 (UTC 30 November 23:07 to 23:14) in this
checkout at `4c2de4e29126` with Node 24.21.0, macOS on AC (load about 10),
and Chromium. Scratch files were removed and scratch edits reversed. The tree
was clean afterwards.

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: after a failed initial read, Back to Board's request takes the keyboard when a later recovery shows Review changes. | A scratch mounted spec in `frontend-tests/review/` used `mountBoardFrame(boardWork([backlog]), wide, "stories", {}, { initialSnapshot: new ReadProblem("did not answer", undefined, "transient"), ci: inertCiReads() })` on a `perspective=intent` address with fake timers. It showed "This page reads the published work at", pressed Back to Board by keyboard, saw no Review changes, focused another element and advanced 16 s. The run printed `ACTIVE AFTER RECOVERY: Review changes BUTTON` and its `toHaveFocus()` on Review changes passed. The run was `npm run test:dashboard:frontend -- 'frontend-tests/review/zz-scratch-stale-return-focus\.spec\.ts$' --reporter=dot`, 1 passed. The symptom reproduces. The fix itself was not tried, because product scratch edits are outside this planning authority. Slice 1's proof settles it. |
| Slice 2: spec-local counters give the same GitHub-ask deltas as `actionsAsked`. | Both specs' hunks of `2ccf0e80` were reversed in scratch, which restored `let requests`/`let asked` counters inside `serveActions`/`interceptActions`. The run was `OPEN_DOUGH_E2E_PROOF_RECORD=/tmp/… npm run test:e2e -- e2e/intent/intent-ci-comparison-retry.spec.ts e2e/intent/intent-ci-comparison-missing-run.spec.ts --repeat-each=3`. The proof record says phase `completed`, strict status `passed`, and 12/12 executions `expected` across 4 tests. The 0e6d5931 hold-and-abort means held reads never reach the server, so no late ask follows the precondition. |
| Finding 3's premise: Review changes then Home can open a Done story at its completion first. | False by retained observation. Plan 914 slice 3 (Delivered, at `cfd07187`) recorded that a route entering through Review changes reads the story review before Story Home, so a Done story's first answer is `initial-sync-required`. Nothing on that path (`pageStoryReviewOpening.tsx`, `IntentStoryEvidence.tsx`, `intentStoryTabs.tsx`) has changed since. |

## Ordered slices

### 1. Back to Board's focus request ends when the read settles without work

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: review is open at a `perspective=intent` address, and the initial
published read has failed and awaits transient recovery. The developer
presses **Back to Board** and moves focus to another control (for example
Start session, which shows without published work). The recovery due
15 seconds later publishes the work, and **Review changes** appears without
taking focus. The control the developer chose keeps it. The pending-read case
still lands focus on Review changes once it shows. The failed-read return in
the frame spec still shows the read problem on the Board.

Change `useBackToBoard` so the request ends, and is never raised, while the
read has settled without published work. Supply that from
`ConfiguredDashboardContent`. Update the hook's comment.

Proof: add a mounted case to `back-to-board-story-review.spec.ts` built from
the reproduction above. Use `ReadProblem` with `"transient"` as
`initialSnapshot` and the recovery clock in the style of
`intent/intent-read-recovery-page.tsx` (`onRecoveryClock`, advancing timers).
Focus a real page control, and assert that it keeps focus once Review changes
is visible. Run it red before the fix on the executing checkout. Then run:

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/(review/(back-to-board-[a-z-]+|review-changes-(current-scope|project-intent))|navigation/development-intent-frame(-sessions)?|intent/intent-session-review-opening)\.spec\.ts$' --reporter=dot
npm run typecheck:dashboard
```

Record the consumer trace for `useBackToBoard`, `reviewChangesTakesFocus`
and `onReviewChangesFocused`, and run any further reader it lists.

Delivered: `useBackToBoard(showsBoard, settledWithoutWork, showBoard)`, with
`ConfiguredDashboardContent` supplying `work === undefined && !reading`. The
new case ran red before the fix (Review changes took focus from Start session)
and green after. The focused command passed 6 files and 21 tests. The consumer
trace's further readers passed: 19 mounted files with 59 tests, and the four
e2e journeys that use `backToBoard`. Learning: the red case fails only after
`expect.element`'s default wait of about 15 s. Green, it takes about 0.1 s.

### 2. The shared CommittedOrigin fake no longer knows the Done precondition

Type: Structure
Status: done
Estimate: 10 active minutes

Weakness removed: the general `CommittedOrigin` fake imports a single
helper's precondition window to count GitHub asks that only two specs read as
deltas. Remove `actionsAsked` from `committedOrigin.ts` and
`storyCiComparisonFixture.ts`. Remove `isDoneStoryPreconditionOpen`, the
`askingThrough` set and the `githubFor` use from `doneStoryPrecondition.ts` if
nothing else uses them, and update its header comment. Restore spec-local
counters in the two CI comparison specs, as before `2ccf0e80`, with unchanged
expected values. Keep the `isDoneStoryPreconditionRead` filters.

Proof: the two specs pass with unchanged expectations, which reproduces the
premise row's 12/12. Run any Done spec the consumer trace reaches through
`committedOrigin.ts` or `doneStoryPrecondition.ts`, the 29 Done specs of
plan 914's slice 5 at most, and type checks:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-ci-comparison-retry.spec.ts e2e/intent/intent-ci-comparison-missing-run.spec.ts
npx tsc --noEmit -p e2e && npm run typecheck:dashboard
```

Search confirms that `actionsAsked` and `isDoneStoryPreconditionOpen` are gone.

Delivered: the two specs' hunks of `2ccf0e80` were reversed exactly, and
both specs pass with unchanged expected values. The type checks passed, and
so did the 29 Done specs the trace reached through `doneStoryPrecondition.ts`.
Other `CommittedOrigin` consumers are proven by the type checks only. They
lose one member that none of them read.

### 3. The phone-width review check sees review below the banner and readable

Type: Structure
Status: done
Estimate: 8 active minutes

Weakness removed: the two-width frame case no longer catches review content
pushed under the banner or cut off at 390px, the column where the
`f6ff7e47` wrap regression occurred. In the `test.each` of
`development-intent-frame.spec.ts`, keep the explanation that
`showsUnconfiguredIntent("Doughnut")` returns. At each width, assert that the
Intent region's top is at or below the banner's bottom and within the viewport
height, and that `readsWhole(explanation)` holds. These are the observations
of the removed 390px case.

Proof: the restored assertion fails under a scratch style that moves the
Intent region under the banner, such as a negative top margin, and passes
without it. Revert the scratch. Then:

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/navigation/development-intent-frame\.spec\.ts$' --reporter=dot
```

Delivered: the two-width case has the removed case's observations back,
using its `intent`, `banner` and `readsWhole` readers. With a scratch
`.intent-perspective { margin-top: -400px; }` it failed at both widths: the
Intent top was about −270 against the banner's bottom of 69. With the scratch
removed it passed, 3 of 3.

### 4. The CI status round-trip helper names the round trip

Type: Structure
Status: done
Estimate: 7 active minutes

Weakness removed: `toggleOnBoard` reads as a Board-only action at its eight
spec callers, but it returns to review and chooses CI status. Rename it in
`intentCiStoryRecords.ts` and every caller to a name stating the round trip,
for example `reviewCiStatusAfterToggling`, and keep its comment. Make no
other change.

Proof: a search finds no `toggleOnBoard(` call outside `toggleOnBoardAndGoBack`.
`npx tsc --noEmit -p e2e` passes. `npm run --silent format` keeps every caller
at 250 lines or under. Because the rename changes no behavior, the type check
proves every call form. Run one renamed caller as a smoke check:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-ci-status-reads.spec.ts
```

Delivered: renamed to `reviewCiStatusAfterToggling` in the support file and
all eight callers. That is 27 one-for-one lines, and the comment is kept.
Formatting changes no caller, and the two largest stay at 245 and 246 lines.
The e2e type check and the smoke run pass.

## Proof ownership

| Promise or correction | Owner | Observable proof |
| --- | --- | --- |
| A recovery after a failed read does not take focus that Back to Board requested | 1 | New mounted case: focus stays on the chosen control after Review changes appears, and the case fails before the fix |
| Focus lands on Review changes after explicit return, including on a pending first read | 1 | Existing `back-to-board-story-review` and `expectBoardWith` readers pass unchanged |
| Failed-read return shows the read problem on the Board | 1 | `development-intent-frame` failed-read case passes unchanged |
| GitHub ask deltas in CI comparison retry and missing-run | 2 | Two E2E specs pass with spec-local counters and unchanged expected values |
| Done-story first read is its completion; read counts unchanged | 2 | Reached Done specs pass with unchanged expected values |
| Review below the banner and readable at 390px and wide | 3 | Restored assertions in the two-width frame case, shown to discriminate |
| Helper name states its round trip | 4 | Search and e2e type check |

## Local gate

Run focused checks at each slice boundary as listed, with
`npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e` for changed
contracts. Run long macOS checks on a fully awake Mac on AC under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)). Apply post-change
refactoring before publication. Hosted CI runs the full groups.

## Preparation review

Refinement was not needed. Each slice owns one finding with its own proof
loop, and the four slices stay under the limit. No remaining slice-specific
concern was found. Slice 1's fix rule is a current decision, and its red-first
case re-observes the reproduced symptom on the executing checkout.

## Execution complete

Product advice: no change to direction or priorities. The outcome review
found one proof gap. No test distinguishes the request ending when a pending
read fails, because a scratch removal of that condition left 26 of 26 focused
tests passing. The follow-up correction is
[plan 922](../922-prove-the-board-return-ends-its-focus-request-when-the-read-fails/PLAN.md).
