# Return to the Board without view switches

**Identity:** SEED-416#return-to-the-board-without-view-switches

**Source:** [Return to the Board without view switches](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#return-to-the-board-without-view-switches)

## Goal and scope

Use the Board as the Dashboard's ordinary entry. Open project, story, and
session review through their existing actions. **Back to Board** returns from
each with the current project and story selection. Preserve direct review,
story, and CI follow-up destinations and browser history. Retire the banner
selectors and their dedicated presentation. Review content, Refresh, and new
destination formats are outside the story.

## Current decisions

- [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  establishes Board-first navigation and one project-qualified Selected story.
  Use the [approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html)
  for the visible return control. Preserve the existing comparison or status
  focus when opening review. The return action focuses **Review changes**.
- Reuse [showStories in the Dashboard route](../../../dashboard/src/dashboardRoute.ts)
  to create an ordinary route to the current project's Board. Its history
  entry leaves review and any retained follow-up destination. The matching
  selection already lives at page level and the Board stays mounted.
  [Story review opening](../../../dashboard/src/pageStoryReviewOpening.tsx)
  still owns the session or story opening, and the current scope still
  follows [Recent stories](../../../dashboard/src/recentStoriesControl.tsx).
  A single return control serves both the ordinary and retained review bodies.
- Keep the [route address contract](../../../dashboard/src/dashboardRouteUrl.ts)
  and the [CI follow-up link](../../../dashboard/src/ciFollowUpNavigation.tsx)
  using it. A bookmarked review has a Board destination even on a fresh tab.
  Story links continue to resolve their named project and story. Settings and
  roster keep their existing history and focus handling. The Sessions sidebar
  retains its existing route to the selected session's Board.
- Follow [Review in Intent](../../../docs/dashboard-ux-ui-north-star.md#review-in-intent)
  by keeping the scoped reading, file browser and Proof surfaces reachable.
  Keep the published review reader and pins under
  [shared published Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads).
  Follow [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [acting as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and the [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Mount the existing configured Dashboard with typed published work, Intent
  locations and file replies, review queries and file diffs, CI observations,
  and session records only where each case consumes them. Use real browser
  reload and history in E2E. Keep E2E control knowledge in the existing
  Dashboard and review page objects.

- Decided on 30 November 2026 during slice 3: Review changes opens a selected
  story's review, not Story Home. Shared helpers reach Story Home through an
  existing route, with no product change. They choose the story through Recent
  stories in review, which opens a new selection at CI comparison. They reach
  Project Intent home through Review changes with nothing selected. A case with
  no existing route uses a direct address as its precondition. A case with no
  route at all stops for another decision.
  A direct-address precondition first reads Project Intent. Specs that count
  a Done story's reads therefore take their baseline once the precondition is
  reached. The expected values for that story stay unchanged.

## Decisive premises

Observed on 30 November 2026 in the owned preparation checkout at
`ef4e722c6084` with Node 24.21.0, macOS on AC, and Chromium.

| Consumer and premise | Observation and result |
| --- | --- |
| The shared Board route works as a review return while the page owns the selected story. | The two review specs below were temporarily extended after observing a Taken story comparison and a Project Intent file and Proof tab. Both added assertions failed on the absent Back to Board button. With a temporary button calling the existing `showStories(source)` at the review composition, all four tests passed. The Taken card remained selected. Project review returned to the Board, browser Back re-entered review, and Forward reached the Board. The scratch established the route and selection seam. Slice 1 owns header placement, focus, and the other review-entry variants. Scratch edits were reverted. |
| Whole-project, story, and session review are already usable independently of a particular banner selection as a product action. | Baseline mounted runs observed Project Intent's reopened file and Proof tab, the Taken story's first changed file, the Backlog explanation, the phone-width toolbar opening, and the published and retained session review destinations. The checks that inspect retired radios or drive them as setup are consumers to retarget before the removal. |
| Current address and scope flows preserve destinations on the real configured Dashboard. | The mounted baseline observed Recent stories switch scope in review and a cold story link wait for the named project's read and focus the card. It also covered roster focus and System settings navigation. Two E2E runs each passed both cases: the retained follow-up URL kept the exact pin through reload and cleared on a new scope, and the project-history run restored the named project's review through Back, Forward and reload and returned through System settings. It also reached different projects' repository files. |

## Ordered slices

### 1. Return from review to the current Board

Type: Behavior
Status: done
Estimate: 15 active minutes

Provide a visible, named **Back to Board** in the shared review header.
Activate it by keyboard and at phone width. From whole-project review,
story comparison or unavailable-comparison status, session comparison, and
retained follow-up review, go to the current project's Board with its current
selection. Preserve the Board's placement rules and existing review opening
focus. Move focus on explicit return to the toolbar's **Review changes**.
Keep browser Back and Forward working from the resulting entries, including
after a direct review arrival. The banner selectors stay usable through
slice 5's test migration and are retired in slice 6.

Proof: extend the focused mounted Review changes, Recent stories in Intent,
and session opening journeys to act on the visible return. Observe the
Board's real selection after return, including a changed review selection.
Use a technology-appropriate phone viewport and assert the named control
is usable there. In E2E, open the review bookmark for a second project from
a fresh visit and use the action, Back, Forward and reload to observe the
actual destinations. Extend the retained follow-up journey to prove its
exact landing is readable when opened by address, its explicit return is
the Board, and the review URL can restore the reading.

Delivered: `BackToBoard.tsx` (`useBackToBoard`, `BackToBoardOnPage`) in the
review header's second grid column, icon-only below 48rem. Focus is a page
request, so a return before published work is read still lands on Review
changes once it shows (`review/back-to-board-story-review.spec.ts`). E2E
`returnToBoard(page)` lives in `intentReviewChangesPage.ts`. Learnings for
later slices: a top-level `<header>` adds a second banner landmark, and any
added header row breaks short-viewport and 200%-zoom Intent layout readers.
Proof: the whole mounted frontend suite passed 1007/1007, and the three planned E2E specs passed.
CI repair (run 46424321185): a title pinned beside the return wrapped under
Linux fonts at 390px. Now only the crumb and its next row share the return's
column, and the return sets no row height, so the header is as tall as before.
Learning: compare header geometry with a wide font such as Verdana, because
macOS fonts hide wraps that CI's fonts produce.

### 2. Mounted proof uses Board and review actions for its setup

Type: Structure
Status: done
Estimate: 14 active minutes

Retarget mounted setup and assertions that only use the banner selector to
reach a reader to the toolbar, session entry, Board return, or an existing
direct address according to the promise. Preserve the story and project
scope, reading place, CI requests, selection, session continuity, failure
and appearance observations. Use the existing test entry to supply a
precondition when the review-opening action itself is outside the boundary.
Keep the selector's own frame coverage until slice 6.

Proof: run the reached mounted specs from the consumer trace and verify
they still observe what they did before the setup move. In particular,
keep the separate whole-project read, comparison or no-comparison
explanation, and terminal or final report continuity observations.

Delivered: mounted setup now reaches review through Review changes, the
session entry, or Back to Board. The shared helpers are `reviewChanges`,
`expectBoard` and `expectBoardWith` in
`review/back-to-board-page.ts`. The published-read-failure case uses the
direct `perspective=intent` address, because the failed read shows no toolbar.
Stand-in mounts built on `mountIntentCiPage` move their route through props,
so they use the fixture's `showDevelopment` and `showIntent`. Proof: 114
focused mounted tests passed.

### 3. Retained browser page objects reach the named destinations

Type: Structure
Status: done
Estimate: 13 active minutes

Move shared browser page-object mechanics that currently route through
`dashboardParts.ts` selector locators onto **Review changes** and **Back
to Board**. Reuse `reviewChangesPage.ts` for review controls and the
existing Dashboard page objects for Board observations. Use domain actions
in `sidePanelPages.ts` phase journeys and preserve each panel continuity
and focus expectation. Replace shared selector assertions with observation
of the reached destination. Keep old locators while direct test callers in
slice 4 still use them.

Proof: rerun Side panel journeys and the reached Intent, story selection,
CI and repository-reading cases behind the changed page objects. Verify
their project, artifact, comparison, and read assertions at the same
boundaries.

Delivered: `reviewCurrentScope` (`intentReviewChangesOpening.ts`) and
`openSelectedStoryHome` (`recentStoriesPage.ts`) are the routes to Project Intent home and Story Home,
and side-panel journeys return through `Intent.backToBoard()`. Eight Intent,
CI and summary helpers now reach Intent without the selector. Proof: 81 E2E
specs plus reruns passed.
`support/selectDoneStoryInIntent.ts` and `intentCiStoryRecords.ts` still use
the selector and move to slice 4. On the Recent stories route, a Done story's
first answer is `initial-sync-required`, because the story-review read comes
before Story Home. `toggleOnDevelopment` adds CI reads and downloads that the
specs count.

### 4. Browser cases reach project, story and session review directly

Type: Structure
Status: done
Estimate: 14 active minutes

Convert direct E2E callers of the radios to the destinations and operations
owned in slice 3. Preserve bookmarked Intent URL inputs, retained follow-up
links, and navigation through Settings, roster and project hide or change.
Read the actual Board or Intent heading or story and named project at each
transition. Keep independently asserted read counts and states. Leave the
one selector-specific presentation check for slice 6.

Move `intentCiStoryRecords.ts` off the selector, keeping its first-answer,
read and download counts. Rename `returnToDevelopment` after its callers move.

Proof: run remaining direct consumers in E2E. Retain and replay the
project-history, CI follow-up and cross-project source-reading cases below.
The route and read checks remain about the project and evidence selected by
the user.

Delivered: `backToBoard()` replaces `returnToDevelopment()`, and
`toggleOnBoard` replaces `toggleOnDevelopment` without extra reads. CI
follow-up now uses Back to Board and Review changes. The side-panel journeys use
`Board.reviewChanges()` and `Intent.backToBoard()`, and about 40 direct callers
are converted. Proof: E2E batches 2 and 3 passed, and so did the project-history,
CI follow-up and cross-project cases. `support/selectDoneStoryInIntent.ts` still
uses the selector and moves to slice 5.
Its direct-address precondition with a counting baseline was tried and saved
in the evidence folder as `s4-done-precondition-attempt.patch`. A trace showed that
review rebuilt by browser Back with a Done story selected reads the project
head's files before the story's own. The radio reads only the completion.
The slice clock records 452 minutes for this slice because it kept running
while the developer's decision was pending. About 11 of those minutes were
active, so this slice is not a real overrun.

### 5. Review opened with a selected story reads only that story

Type: Behavior
Status: done
Estimate: 15 active minutes

Authorized by the developer on 1 December 2026. When review mounts with a
story already selected, including arrival through browser Back, it reads that
story's evidence and skips the project head's repository files. A Done story's
first file-browser read is its completion, as it was through the radio. Then
move `support/selectDoneStoryInIntent.ts` off the selector through the
direct-address precondition, reapplying the saved
`s4-done-precondition-attempt.patch`. Server GitHub call counts in the
fixtures' `serveActions` and `interceptActions` take their baseline once the
precondition is reached, and the specs keep their expected values. Remove the
`development` and `intentChoice` part locators when no caller remains.

Proof: a focused mounted case shows that review mounted with a selected Done
story makes no project-head locations read, and that it fails without the fix.
The 29 specs in `s4-specs4.txt` pass with unchanged expected values.
`intent-done-project-refresh` reads only the completion.

Delivered: `useShownIntentLocations.tsx` reads locations only while the
project's work is followed. The new mounted spec
`intent-done-review-after-project.spec.ts` fails without that guard. The Done
helper now opens through `support/doneStoryPrecondition.ts`, whose window
belongs to its page and its fake GitHub. `CommittedOrigin.actionsAsked`
counts GitHub calls, leaving out those made while the precondition is open.
Proof: the 29 Done specs pass with unchanged expected values, the mounted
intent and review groups pass 466 out of 466, and 17 consumer specs pass.
CI repair (run 46527795448): the precondition's Project Intent reads finished
before Back to Board on CI, and their cached answer removed a later read. The
precondition now holds its Intent and story-review reads unanswered and aborts
them, so the result does not depend on timing. A forced-ordering reproduction
fails before the repair and passes after it.

### 6. Enter review without the banner view switches

Type: Behavior
Status: done
Estimate: 12 active minutes

On an ordinary visit at wide and phone widths, the configured project's
Board is visible. The banner has the project, sessions and settings
controls. Reach review and return through the supported actions. Remove the
Development and Intent radios, their marks, selector-specific layout CSS,
banner wiring, and selector-only proof. Keep the existing route address
reader, Board and review composition, project selector CSS and contextual
actions. Update comments that ascribe a remaining route or review entry to
the retired selector, including the project review opening path.

`intent/intent-project-visit-selection.spec.ts` and its fixtures still use the
radios. That case's promise is that a story reselected on the Board opens at CI
comparison through the Intent radio. Review changes instead opens the review
comparison. Retire that radio-only promise here, and keep the in-Intent
selection, Optimization Candidates and CI status observations through Review
changes or Recent stories.

Proof: the mounted frame proves the radios are absent, both review actions
are reachable in context, and the remaining banner and toolbar controls fit
at phone width. Keep the published-read failure split, scoped review, direct
link, history, settings, roster and side-panel observations from the earlier
slices. Run affected browser consumers and type checks for the banner
contract, including stand-in callers that mount it directly.

Delivered: the banner holds Sessions, Project and System settings. The
selector components, marks and CSS are removed. The route's `showIntent`
replaces `selectPerspective`, and the `perspective=intent` address contract
stays. A new two-width case in `development-intent-frame.spec.ts` proves the
radios are absent, both review actions are reachable, and the toolbar fits.
Proof: the whole mounted suite passed 1008 out of 1008, and 51 reached E2E
specs passed.

## Execution complete

Product advice: no new story now. Story Home still works but takes more
steps than before: Review changes, then on a phone the Files toggle, then Home.
Judge it on the next real reviews of a just-delivered story. If it proves
awkward, add a Story Home entry to "Act on the selected completed story from
the toolbar", or link the review header's "Selected story" crumb to Home. The
retrospective's correction is
[SEED-416#correct-the-board-return-focus-request-and-proof](../921-correct-the-board-return-focus-request-and-proof/PLAN.md).
Its first fix is a Back to Board focus request that can wait out a failed
published read and later take the keyboard.

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into any delegation or repair. Apply selected MakeMe and
page-object conventions before test edits. A delegated focused command
starts with `npm run --silent lint -- --authored &&`. Keep default test
timeouts. Run long commands on a fully awake Mac on AC under
`caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md).

Preparation passed 43 mounted cases and 4 E2E cases using the commands
below. The scratch run used the
first runner with filter
`frontend-tests/review/review-changes-(current-scope|project-intent)\.spec\.ts$`.

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/(review/review-changes-(current-scope|project-intent)|navigation/(development-intent-frame(-sessions)?|story-url-(arrival|destination-unavailable)|recent-stories(-scope)?)|configuration/(system-settings-navigation|project-hide-selection)|intent/(intent-recent-stories|intent-bookmark-scope-label)|sessions/recently-done-sessions-select-mount)\.spec\.ts$' --reporter=dot
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- 'frontend-tests/intent/intent-session-review-opening\.spec\.ts$' --reporter=dot
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/intent/intent-ci-follow-up-return.spec.ts
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- e2e/navigation/development-intent-history.spec.ts e2e/intent/intent-code-browse-projects.spec.ts
```

Re-run the installed consumer trace against actual changes and follow
transitive page-object and fixture consumers. Preparation searched
`PerspectiveSelect`, `PerspectiveMarks`, `selectPerspective`,
`intentChoice`, `perspective=intent`, `showStories`,
`Review session changes`, and `returnView`. Preserve the following proof.

| Reached boundary | Disposition and observation |
| --- | --- |
| Configured frame, Board and review | Run the mounted review, Recent stories, and session-opening readers for actual comparisons, no comparison, project source and Proof, selected identity, and return focus. Include header and system appearance, launch placement, and Board session mount readers when banner props or layout change. |
| Selected route, history and settings | Run mounted story arrival and unavailable destination, roster, project hide and Settings navigation. Run E2E history, direct project review, retained follow-up, and settings or project hide readers reached by the diff. Preserve URL, current project, authentication scope, and focus cues. |
| Test helpers and real browser consumers | Run the suites using the changed parts in `dashboardParts.ts`, `sidePanelPages.ts`, Intent reading and CI helper families, and the mounted frame, tree and session fixtures. Retarget end-to-end actions through their existing owners and retain their paths, exact pins, request counts and session cues. |
| Historical records and generic preparation state matches | Excluded. The navigation change reaches neither prior story/session evidence nor the preparation-state schema and badge readers. |

Run focused checks at each slice boundary, with `npm run typecheck:dashboard`
and `npx tsc --noEmit -p e2e` for changed UI and page-object contracts.
Apply post-change refactoring before publication. Hosted CI runs the full groups.

| Seed promise | Owner | Observable proof |
| --- | --- | --- |
| Story review and return with current project and story, including a changed selection | 1, 2 | Mounted comparison and actual selected Board card after changing Recent stories and returning |
| Project and session review, phone control, keyboard return | 1, 2, 6 | Mounted named action and real Board focus, Project Intent repository browser and exact session comparison |
| Direct bookmarks and browser history, roster, settings, and story references | 1, 3, 4, 5 | Real browser address and content after navigation and reload, mounted story-reference and roster focus and recovery |
| Ordinary Board entry and removal of the banner view switches | 6 | Mounted default Board and scoped review flow with the old radiogroup absent at both widths |

## Preparation review

The slices use the same project-qualified selection, existing address
reader, and route transitions. The temporary selector remains accessible
through the two test layers' migration so each intermediate change can be
checked before removal. Separate mounted, shared browser and direct
browser consumer groups bound that migration. Additional slice-plan
refinement was unnecessary. No remaining slice-specific concern was found
within these route and proof boundaries.
