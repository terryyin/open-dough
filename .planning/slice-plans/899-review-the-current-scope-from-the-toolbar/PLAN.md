# Review the current scope from the toolbar

**Identity:** SEED-416#review-the-current-scope-from-the-toolbar

**Source:** [Review the current scope from the toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar)

Design evidence: the seed's
[approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
Only its **Review changes** button applies here: left of the action row,
`git-compare` icon, label under the icon on wide screens, icon only with the
accessible name and tooltip on narrow screens. The mockup's in-page reader,
pressed state and Back to Board are not part of this plan.

## Goal and scope

A developer on the Board reaches the right review from one place. With a
story selected, the action opens that story's whole-story review. Without a
selection, it opens Project Intent. The seed's Scope and Key examples are the
promise. This plan does not restate them.

- One domain rule: *open the review of the current scope*. With a selected
  story, it calls the same opening request a card's Review changes uses today
  (`open` in [pageStoryReviewOpening.tsx](../../../dashboard/src/pageStoryReviewOpening.tsx)),
  with no session. Without one, it calls the same `showIntent` the Intent
  selector uses ([ConfiguredDashboard.tsx](../../../dashboard/src/ConfiguredDashboard.tsx),
  `selectPerspective("intent")`). The provider already holds both. Expose
  the rule there instead of adding a toolbar-side copy.
- The action is offered whether or not a story has a comparison. Intent's
  own lens (`storyReviewOffered` in
  [storyReviewLandedRun.ts](../../../dashboard/src/storyReviewLandedRun.ts))
  keeps deciding what the story view says. That function stays.
- Card removal: `StoryReviewAction` leaves `StoryCard` and `DoneStoryCard`.
  `ReviewChangesButton` stays for **Review session changes**.
- Exclusions: selectors, perspective URL, Back to Board, the pressed state,
  and Intent's reading and comparisons. Those belong to the
  [Board-return story](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#return-to-the-board-without-view-switches)
  or are unchanged.
- Assumption: the
  [Dashboard action row](../../../dashboard/src/DashboardActions.tsx) is on
  trunk at Take. The story's recorded dependency holds the
  start until then. Put Review changes in that row with the row's own
  wide and narrow forms, and add no second width rule.

## Current decisions

- [ADR 0008 Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts):
  the action reads the Selected story and doesn't change it. "Opening its
  review in Intent" remains a way to set it, through the card-free paths that
  already exist. The selectors and perspective stay, so no ADR clause changes.
  [Dashboard UX/UI North Star](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
  already says Review changes opens the selected story's cumulative diff.
  It stays true.
- North Star
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  add no test-support wrapper. The e2e journeys keep opening review through
  [reviewChangesPage.ts](../../../dashboard/test-support/reviewChangesPage.ts)
  and its opening module, which alone learns that the entry is now "select
  the story, press the toolbar's Review changes". The four e2e specs and the
  test-support files that pressed `reviewChanges(card)` directly move to that
  page object. `reviewChanges` and `storyReviewNames.cardAction` are then
  removed, not renamed.
- North Star
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  the new mounted cases are plain Vitest Browser Mode in
  `dashboard/frontend-tests/`, acting without `act` wrapping.
- PFE: reuse the existing opening request, first-file arrival
  (`useStoryReviewArrival`) and page-kept Intent reading place
  ([pageIntentReading.tsx](../../../dashboard/src/pageIntentReading.tsx)).
  Add no new reader, route or state.
- A page object selects a story by clicking the card's empty area only when
  it is not already selected. A second click clears the selection, per
  ADR 0008.

## Decisive premises

Observed in this preparation workspace at `337c7ea13`, macOS, Node 24.21.0,
29 November 2026, after `npm ci` in the worktree. Load average 11.87 at
10:45. Scratch edits were reverted, and afterwards `git status` showed only
this story's seed.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| Opening review for a selected Backlog story with no landed run lands in Intent and explains the gap | The scratch removed the `storyReviewOffered` gate from `StoryReviewAction`, so a Backlog card rendered Review changes, the same `open` request slice 1 calls. A scratch mounted spec built `mountBoardFrame(boardWork([story]))` with `intentReadsPublishing` and `inertCiReads`, clicked it, and ran `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npx vitest run --config dashboard/frontend.vitest.config.mts <scratch spec>` | Passed (3.7 s): the Intent radio was checked, the Selected story header showed the title, and its status read "No comparison is available." An earlier run whose Intent location selected no path failed with a `reviewFileTree` TypeError. That is fixture shape: the case's location needs a selected file. |
| No selection → Project Intent with its kept reading place | Code identity: the provider's `showIntent` is `ConfiguredDashboard`'s `() => selectPerspective("intent")`, the function the Intent selector calls. The reading place survives "Development and back" per [intent-reading-place.spec.ts](../../../dashboard/frontend-tests/intent/intent-reading-place.spec.ts) | Same operation, not a proxy. Slice 1's case 3 observes it through the toolbar |
| The action row can reach the opening provider | [PageFrame.tsx](../../../dashboard/src/PageFrame.tsx) renders its `children`, which include the banner, inside `StoryReviewOpeningProvider` at `337c7ea13` | A row placed below the banner is inside the provider. Recheck the first story's landed row at Take. A row outside the provider means moving the provider up one level inside slice 1 |
| Consumers of the card's Review changes | The scratch deleted `reviewChanges` from [storyCardControls.ts](../../../dashboard/test-support/storyCardControls.ts). Then `npx tsc --build dashboard/tsconfig.json` and `npx tsc --noEmit -p e2e` | Errors in exactly `intentReviewChangesOpening.ts`, `snapshotButtons.ts`, `storyCardPages.ts`, `storyReadinessScan.ts`, `e2e/intent/intent-story-changes-moves.spec.ts`, `e2e/intent/intent-story-completed.spec.ts`, `e2e/review/story-card-review-arrival-race.spec.ts`, `e2e/review/story-card-review-intent.spec.ts`. The mounted specs naming the card button are `navigation/accessible-board-keyboard.spec.ts` (Taken tab stop) and `review/story-review-action-mount.spec.ts`. 31 e2e specs reach the entry through the page objects |

## Ordered slices

### 1. Review changes in the action row opens the current scope

Type: Behavior
Status: done
Estimate: 15 active minutes.

Pre-condition: the action row on the Board, with a selected Taken story that
has a published comparison, a selected Backlog story with no landed run, or
no selection after a Project Intent file was read.
Trigger: press Review changes in the row, by mouse or keyboard.
Result: these match seed examples 1, 2, 3 and 5. Intent opens at the story
with its first changed file. Or the story header says "No comparison is
available." Or Project Intent shows the same file and view. At a phone width
the action is an icon with the accessible name "Review changes" and opens
the same scope. Card buttons still exist in this interim. Slice 2 removes
them.

Add the current-scope rule to the opening provider and a Review changes
action at the left of the row that calls it.

Proof: mounted specs on `mountBoardFrame`, one case per result above.
Selected-story results live in
`dashboard/frontend-tests/review/review-changes-current-scope.spec.ts`.
The no-selection result lives in
`dashboard/frontend-tests/review/review-changes-project-intent.spec.ts`
so each file stays within the 250-line check. Each result fails first
with the action absent. `npm run typecheck:dashboard` passes.

### 2. The toolbar is the Board's one whole-story review entry

Type: Behavior
Status: done
Estimate: 15 active minutes. Command time does not count.

Pre-condition: Taken and Recently done stories that offer review today, and
a Recently done session with published changes.
Trigger: look at the cards; open a story's review through the e2e journeys;
press Review session changes.
Result: no Story card has a whole-story Review changes button (seed example
4). Every journey that opened review from a card opens it by selecting the
story and pressing the toolbar action, with the same Intent outcomes.
Review session changes still opens the session's scope.

Remove `StoryReviewAction` from both cards. Move the opening page object in
[intentReviewChangesOpening.ts](../../../dashboard/test-support/intentReviewChangesOpening.ts)
and `storyCardPages.openChanges` to select-then-press. `expectReviewChangesOffered`
becomes the toolbar action being enabled. Move the four direct e2e specs and
`snapshotButtons`/`storyReadinessScan` to the page object or to their changed
card expectation: no Review changes count on cards, and no Review changes
tab stop. Remove `reviewChanges` and `storyReviewNames.cardAction`. Then
retarget the arrival-race spec: selecting story B and pressing the action
while A is opening still lands on B. Delete `StoryReviewAction.tsx` and
replace `story-review-action-mount.spec.ts` with a mounted assertion that
cards render no Review changes. Slice 1's spec owns the offered and opened
cases. Remove the Taken tab stop from `accessible-board-keyboard.spec.ts`.

Proof: the mounted card assertion fails first while the cards still render
the button. The e2e consumer selection below passes, and the existing
session-review cases (`e2e/intent/intent-session-scope.spec.ts`, the mounted
`stories/recently-done-session-review-mount.spec.ts`) still pass. `npm run typecheck:dashboard` and
`npx tsc --noEmit -p e2e` pass.

## Proof and local gate

From the checkout root. Run long checks on an awake macOS machine on AC
under `caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md). Apply the
shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff, and carry this link into every
delegation brief.

The local gate is the affected mounted specs, the e2e specs that reach the
moved entry, and both typechecks. The full frontend and e2e groups are not
the gate. Only the selection below reaches the card's Review changes, as
the consumer premise records, and hosted CI runs the rest after
publication.

```sh
# Mounted
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- \
  'frontend-tests/(review/(review-changes-current-scope|review-changes-project-intent|story-review-action-mount)|navigation/accessible-board-keyboard|intent/intent-session-review-opening|stories/recently-done-session-review-mount)\.spec\.ts$'
# E2E consumers of the moved entry
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- $(grep -rlE 'openIntentReviewChanges|beginIntentReviewChanges|expectReviewChangesOffered|reviewChanges\(|\.openChanges\(|storyReadinessScan|snapshotButtons|openPublishedSessionReviewChanges' e2e --include='*.spec.ts')
npm run typecheck:dashboard
npx tsc --noEmit -p e2e
```

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| 1. Selected Taken story → its first changed file in Intent | 1 | Mounted case: the Intent radio is checked and the path reading shows the first changed file. E2E journeys through the page object keep their Intent assertions after slice 2 |
| 2. Selected Backlog story, no landed run → "No comparison is available." | 1 | Mounted case: the Selected story header status |
| 3. No selection after a Project Intent file read → same file and view | 1 | Mounted case in `review-changes-project-intent.spec.ts`: the Project Intent path reading and the chosen view after Development and the toolbar action |
| 4. Review session changes unchanged, no card Review changes | 2 | Mounted card assertion; `recently-done-session-review-mount` and `intent-session-scope` keep the session scope |
| 5. Phone width → icon with the accessible name, same scope | 1 | Mounted case at 390 px width: accessible name "Review changes", hidden label, opens the scope |

## Execution

- Mode: story-branch. Checkout: `/Users/terryyin/git/open-dough/.worktrees/review-the-current-scope-from-the-toolbar`. Branch: `cursor/review-the-current-scope-from-the-toolbar`. Remote: `origin`. Trunk: `main`.
- Published claim: `0f8c1d7c7ab6f76bba0f831e4c1d3d46885dfa20` on `origin/cursor/review-the-current-scope-from-the-toolbar`. The Take on trunk is `pendingCi: unobserved`.
- Slice 1 accepted revision: `0f03254093254bf6eeff8ca768fcff8eb4f56e0e` on `refs/heads/cursor/review-the-current-scope-from-the-toolbar`. Suffix base: `0f8c1d7c7ab6f76bba0f831e4c1d3d46885dfa20`. Observer reused: `/tmp/dough-ci-501/watch-QmYGCR`.
- CI: GitHub Actions, workflow `ci.yml`, display name `CI`. Observer: `/tmp/dough-ci-501/watch-QmYGCR`, watching `terryyin/open-dough` `cursor/review-the-current-scope-from-the-toolbar`.
- Readiness: Changed since readiness review. Recorded Ready stands; this execution does not renew it.
- At Take, `ConfiguredDashboardContent` renders `DashboardActions` as page children inside `StoryReviewOpeningProvider` in `PageFrame.tsx`. The row does not need the provider moved.
- Slice 1 proof host: macOS, 16 cores, load 5.94 / 4.15 / 3.18 at dispatch. Run the focused mounted spec and dashboard typecheck. Reconsider if load exceeds the core count or a focused run stays unfinished for several minutes.

## Learnings

- The first slice attempt used 17.2 active minutes and overran once (`storyOverruns` 1). The no-selection case failed in the full file because every `boardWork` shares revision `"a".repeat(40)` and `keptAnswer` keeps the first Intent locations for that source and revision. Alone, the case passed. Its `boardWork` now uses `"b".repeat(40)`. The restarted slice used 7.8 active minutes.
- The no-selection proof is `review-changes-project-intent.spec.ts`. The selected-story proofs stay in `review-changes-current-scope.spec.ts`. Both are under 250 lines.
- Slice 1's published toolbar button was visible on a failed read with no snapshot, so `snapshotDependentControls` counted 1. Repair `ef9f802eb` renders Review changes only while published work is shown.
- Slice 2 stays in this story: the card button and its journeys ship together. The first two slice 2 attempts overran before the journeys passed (`storyOverruns` 3). `expectReviewChangesOffered` now waits until the story card is visible, so a later offline read still finds the card that was on the Board. `selectStory` pages that card's column into view before clicking its heading, which is what a 390px Board needs when Taken is off screen. The restarted proof passed.
- CI run 46346540212 on `3ade177a2` failed `board-height.spec.ts`: ten done cards without Review changes end at 1856, and four backlog stories made the shown Board 1925 tall, so Show older no longer sat 48px below it. That case now shows two backlog stories. The done column's end stays 1856, and two stories leave the shown Board near 929 locally.

## Preparation review

Slice-plan refinement was not needed. Slice 1 adds the action and its proof
loop. Slice 2 moves the consumers, and its proof loop is the moved journeys.
Removing the card button without moving its consumers would break CI, so
those stay together. No remaining slice-specific concern was found. The
interim card buttons in slice 1 are an accepted trade-off that slice 2
replaces. The dependency on the first story's action row is recorded on the
story and is not a readiness concern.

## Execution complete

Product advice: no change. One toolbar Review changes opens the selected
story's whole-story review, or Project Intent when nothing is selected.
Cards no longer offer that action, and Review session changes still opens
the session. The near-future direction is keeping a story's intent in the
tests that observe it; these journeys already do that, so nothing new is
queued.
