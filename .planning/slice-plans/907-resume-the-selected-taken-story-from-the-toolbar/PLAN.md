# Resume the selected Taken story from the toolbar

**Identity:** SEED-416#resume-the-selected-taken-story-from-the-toolbar

**Source:** [Resume the selected Taken story from the toolbar](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#resume-the-selected-taken-story-from-the-toolbar)

## Goal and scope

A developer can select a Taken story and return to its current terminal,
resume its saved execution start, or follow up on the story in the Dashboard
action row. Use the responsive Selected story actions group from the
[approved mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
Show labels below the icons at wide widths and keep accessible names and
tooltips when the labels are hidden. Use the same Side panel, launch and
Follow up workflows.

The Backlog sibling owns moving Inspect story and Notes for all stages.
The Review changes and Recently done siblings own their respective actions.
The existing action row can host this outcome. When those siblings have
changed the row, extend its group and share its control presentation.
On either baseline, put the group before the project Start session and after
Review changes when present. Keeping these changes reconciled is normal
integration work. Each story can start independently.

## Current decisions

- [ADR 0008, Dashboard UI concepts](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
  gives selection and Side panel content separate responsibilities. Read
  the selected project and identity through `useStorySelection`, and use
  the current `PublishedWork.taken` entry. The toolbar has no selection
  writer of its own. `openSession` keeps the host-qualified record and opener
  in the Side panel. Key the terminal control by the target session so focus
  can return to the original control or use the existing fallback when the
  selection or current session changes.
- PFE found the current card's oldest-first open-session list in
  [agentLaunch.ts](../../../dashboard/src/agentLaunch.ts) and the attach
  predicate in [sessionAccess.ts](../../../dashboard/src/sessionAccess.ts).
  Reuse both in one current-terminal choice for the toolbar and card. Pick
  the last record with terminal access. Later unavailable or report-only
  records do not displace it. An entry marked Done retains its direct
  session access. Whole-story Follow up uses all the story's retained
  sessions via `storySessionsOf`, as `TakenStoryFollowUp` already does.
- Reuse [StartLaunch](../../../dashboard/src/StartLaunch.tsx) for a kept
  execution and [TakenStoryFollowUp](../../../dashboard/src/FollowUp.tsx)
  with its existing `StartSession` dialog. Consume the existing typed
  machine-session data and published entry. Keep the existing kept start's
  evidence, open-session and startup gates, with the card's reason and
  launch answer available to the moved control. Preserve the focus handoff
  to the launching story's card and then its listed session while the
  developer is still there. Keep any pending handoff on its original
  story when selection changes.
- The row and its controls use the current card startup status. Give the
  toolbar access to the same story-scoped status/reason element. Bind
  attempts and dialogs to their original story, and share the action
  layout rather than adding another breakpoint.
- Follow the North Star on
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [acting as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows),
  and [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Mount `ConfiguredDashboard` through the existing `mountBoardFrame` for
  selected action behavior. Supply typed published work, machine reads and
  the existing terminal transport substitute when needed. Use the E2E page
  objects for changed journeys and keep session-level access in their
  session-entry objects. Existing Board-only test harnesses that need the
  row exercise the real frame. Add no test-support wrapper.
- `StoryCardLaunches`, `SessionEntry` and `StartLaunch` are near or above
  the project's 250-line check. Keep new toolbar rendering outside them
  and move responsibility with its consumer. Apply the same check to the
  two large E2E page-object modules as the locators move.

## Decisive premises

Observations used the owned worktree at `2f9622d74` on macOS, Node 24.21.0
and Chromium on 30 November 2026. All product and test scratch changes
are disposable.

| Premise | Consuming operation and observation | Result |
| --- | --- | --- |
| The real toolbar can open the selected Taken story's current eligible terminal independently of panel state | A temporary `DashboardActions` button read `useStorySelection`, the published Taken list and `storyCardSessionsOf(...).findLast(...sessionAccess...)`. It passed the exact record and trigger to `openSession`. A temporary `taken-toolbar-observation.spec.ts` on `mountBoardFrame` used two Taken cards. The first held two attachable sessions and a newer unavailable session. It looked up the shown session entry by its host-qualified key, switched selection while attached, closed the terminal and reopened it for the second card. Command used the mounted runner below with the filter `'taken-toolbar-observation\.spec\.ts$'`. | The case failed at the missing trigger before the probe edit. With the edit it observed `claude:current`, seen on the owning entry, focus returned to the matching opener, selection stayed on the second card on close, and clearing selection removed the trigger. One case passed. |
| A kept Taken start really resumes its workspace and uses its special launch path | Existing `agent-launch-start-taken.spec.ts` and `agent-launch-base-ci.spec.ts` in the E2E baseline below created a kept start with a refused first launch, resumed it from Taken, inspected the workspace and claim, and exercised the failing base CI case. Mounted `board-paging-launch-dialog.spec.ts` opened and dismissed the kept dialog in a paged Board. | Same workspace, one claim, kept offer gone after launch and after reload, and no new CI question on resume. The paged Board retained its reading position. |
| Follow up derives from all retained session access and submits the Taken source | The mounted `follow-up-availability.spec.ts` and E2E `agent-launch-follow-up-session.spec.ts` exercised Done session availability, then opened the story dialog, submitted Taken context, and observed the resulting launch. | The reopenable Done session withheld whole-story Follow up. After loss of its conversation the story and session routes both worked with their own context. |
| An actual host attachment survives changes around the Side panel | `side-panel-terminal-continuity.spec.ts` opened the terminal and used its recorded attachment and typed lines through Board, Intent, covering width and reload. | The same attachment handled both lines before reload and the new attachment restored its width after reload. The mounted probe separately exercised changing the selected story while open. |

## Ordered slices

### 1. Launch journeys name the current Taken terminal separately from a Session entry

Type: Structure
Status: done
Estimate: 12 active minutes

Group the E2E launch callers that ask for the current terminal of the
newly Taken story behind the existing Board and launch page objects.
The page-object operation still reaches the current entry on the card in
this slice. Keep assertions about session listing and host identity on the
entry. Use the existing explicitly addressed entry access for Backlog,
retained Done and secondary sessions. Keep the original keyboard and
attachment observations. This gives slice 2 one location to switch the
current Taken terminal to the row.

Proof: the affected launch, Cursor trust, and newly started ad hoc cases
identified in [consumer evidence](terminal-consumers.md) still exercise
their original starts, host attachments and saved records. Inspect any
shared opener such as `startedSessionTerminal` at its caller. Select for
the row in the later slice only when the subject is actually Taken.

Delivered: `dashboard/test-support/currentTakenTerminal.ts` holds
`currentTakenTerminalControl` and `openCurrentTakenTerminal`, used by the
launch consumers and the shared `startedSessionTerminal` and
`openWhileStarting` openers. 23 E2E cases passed. When slice 2 repoints
them, decide whether the focus-to-reveal step still applies and update the
"entry's Open terminal" comments and test names in the codex, instructed,
ad hoc terminal and Cursor launch-page specs.

### 2. Open the selected Taken story's terminal from the row

Type: Behavior
Status: done
Estimate: 12 active minutes

Select a Taken story with open sessions. Its row offers Open terminal for the
newest attachable one and opens that exact session. Show the row on desktop
and at 390 px. Change the selection with the terminal open, then close and
open from the new selection. Verify the original session stayed in the
Side panel until Close, and verify selection and focus return with both a
matching and a replaced opener. Clearing the selection removes this action.

Reuse one read of the current candidate for the story. Point slice 1's
page-object operation at the row. In a journey that names the story,
select it only when it is a different selection. Keep the entry's
current Open terminal during this slice so remaining journeys stay
usable. Slice 4 removes that duplicate.

Proof: a new mounted `launches/selected-taken-terminal.spec.ts` with the
real Board frame. Assert the actual shown session entry as well as the
panel heading and focus. First run it without the new row action and
observe its failure at the expected trigger. The 390 px case observes
named icon presentation and opens the terminal. Replay slice 1's affected
E2E journeys with the new opener and the same attachment assertions.

Delivered: `SelectedStoryActions.tsx` renders the Selected story actions
group through the shared `DashboardAction` presentation, and
`currentTerminalOf` in `sessionAccess.ts` makes the current-terminal choice
that slice 4 reuses for the card. E2E journeys select the Taken story with
`selectTakenStory` in `currentTakenTerminal.ts`, which pages to Taken first
at narrow widths. Mounted `boardReading.selectStory` is the mounted
selection gesture. Use `DashboardAction` for Start execution and Follow up.
The Codex launch spec timed out once at load 18 and passed at lower load.

### 3. Existing-session journeys keep addressing the intended session

Type: Structure
Status: done
Estimate: 15 active minutes

Prepare the existing-session E2E consumers for slice 4 while both entry
points exist. Use the row when the journey asks to open the current terminal of a Taken
story. Use the existing sidebar or a secondary session entry for a
session-specific request where that preserves the original assertion.
Keep direct entry checks when they are about another stage, a retained
Done session, or another access mode. Keep each case's original session,
attachment, focus and lifecycle assertions. A card- or entry-scoped
negative assertion still reads the card or entry, even if a separate
step exercises the row.

Proof: run the affected [existing-session E2E callers](terminal-consumers.md),
including the terminal continuity, terminal Close and story review
journeys. The continuity case still observes one attachment for both
lines, and the review cases still exercise the same terminal and reviewed
scope. A sidebar-origin journey still proves that opening the panel can
select its story independently. The installed terminal journey also
synchronizes with acceptance and settlement of each launch before it
asserts the resulting card's session list.

Delivered: 15 existing-session journeys open or check a Taken story's
current terminal through `currentTakenTerminal.ts`
(`expectCurrentTakenTerminalOffered` for presence). Sidebar-origin,
Backlog and retained Done journeys keep their entry access.
`installedStoryBoard().startSettled` synchronizes the installed terminal
journey with each launch's acceptance and settlement.
`storyCardSessionListing.ts` skips the entry Open terminal check for a
Taken card's newest session; slice 4 should assert its absence there. A
scratch removal probe passed 49 of 50 after routing. Its one failure,
`expectCursorSessionActions`, was fixed after that run, so recheck
`agent-session-cursor` on the real removal. Rerun slice 3's 50-case
selection (`slice-3-e2e-1` in the evidence directory) on the final
rendering.

### 4. Taken cards keep the session and its session-specific actions

Type: Behavior
Status: done
Estimate: 15 active minutes

From the Taken card's list, remove Open terminal only for the record
presented by the row. Compare its host-qualified identity using the same
current-session choice as slice 2. Its entry, status, notices, Session
details and other applicable actions remain available. Open an older
session from its own entry and a retained Done session from its own
history. Final reports, unavailable sessions and other stages continue
using their normal entry controls.

Proof: the mounted toolbar case must fail with the duplicate in place.
Exercise an older open session and retained Done access through their
entry buttons. Adapt the mounted paging, Side panel width, Recent stories
and scan-emphasis readers to their respective surfaces. Use a sidebar
opener to retain the Recent stories test's proof that opening a session
can select its story. Keep the scan-emphasis facts and order assertions on the
card and exercise remaining entry controls in their native keyboard order.
Run slices 1 and 3's E2E selections on the final rendering.

Delivered: `StoryCard` passes its Taken membership as `terminalInRow`,
and `CardSessionList` in `StoryCardSessions.tsx` hides only the
`currentTerminalOf` record's Open terminal. Older, Done-history and other
stage entries keep theirs. The width readers and paging test 1 run on
`mountBoardFrame` and open through the row (`openSelectedTerminal`).
Paging test 2 stays on `mountBoard` with the Sessions sidebar opener
(`openFromSessionsSidebar`), because the frame harness has no accepted
launch with session listing. Its terminal is only setup for a Backlog
launch. `board-frame-mount.ts` gained a `sessionsSidebar` preference
option. `StoryCardLaunches.tsx` is at 248 lines, so slice 5 must move
responsibility out before adding to it. The final runs passed 75 E2E and
69 mounted cases.

CI repair of run 46332848242: `board-scroll-side-panel.spec.ts` was a
missed reader of the width page object. It now accounts for the Dashboard
actions row, and mounted `selectStory` pages to a column the Board does
not show. `agent-launch-start-cursor.spec.ts` now checks the row's current
terminal. The whole dashboard-frontend group passed locally (968 tests).
Readers of a changed page object need a whole-group run, not a trace of
the slice's own files.

### 5. Row and card share the story's launch handoff and reasons

Type: Structure
Status: done
Estimate: 12 active minutes

A slice 5 attempt returned before editing because the plan named no shared
owner for state that a row trigger and the card both need (developer chose
this split on 30 November 2026). The card's `launchedHere` focus handoff is
`useState` in `StoryCardLaunches.tsx` set only by its own `onStart`. The
startup, unread-evidence, open-session and answer reason ids come from
`useId` in `StoryCard.tsx`. `StartLaunch.tsx` (249 lines) renders its
trigger, answer and dialog as one component. Evidence:
`slice-5-report.md` in the execution evidence directory.

Move the start callback and the launched-session focus target into one
page-scoped owner keyed by story identity. `ConfiguredDashboard` provides
it, and the Board-only mount harness supplies it too. Derive the reason
ids from the story identity, as the `story-detail-*` id already is.
Extract `StartLaunch`'s card trigger so a caller can supply its own
trigger. Behavior stays unchanged.

Proof: the story-card launch, startup, startup-recovery, responsive
startup and Board paging launch-dialog mounted readers, plus the consumer
trace's selection. Typecheck the dashboard.

Delivered: `storyLaunchHandoff.tsx` owns the start callback and the
launched-session focus target per story. `ConfiguredDashboard` provides
it, and the mounted harnesses that render cards outside it supply
`StoryLaunchHandoffOnPage`. The hook throws without one. The handoff
clears once its session is listed, so later remounts don't refocus; the
old in-card remount refocus is gone too. `storyReasons.ts` derives the
startup, evidence, open-session, dependency and answer ids from the story
identity. `StartLaunchTrigger.tsx` holds the card trigger, and
`StartLaunch` accepts a supplied `trigger`. The final runs passed the
whole dashboard-frontend group (968) and 7 E2E focus-handoff cases.

### 6. Selected kept execution starts resume the saved workspace

Type: Behavior
Status: done
Estimate: 15 active minutes

Select a Taken story after a launch refused and retained the start.
Start execution appears in the row and opens the existing kept dialog
with the saved workspace and settings. Resume through that dialog. The
card retains the refusal answer before retry, explains startup when
running, and lists the new session after success. Verify focus handoff
and keep the callback's target stable across selection changes. A second
Taken story without a kept start offers no Start execution. Verify the
existing open-session, unread-evidence and startup guards and their
descriptions on the row. Keep state and focus that outlive the selected
trigger with slice 5's page-scoped owner and the card.
In the same mounted frame spec, observe that after a launch hands focus
to its listed entry, a later remount of that entry does not take the
keyboard. Use the Take moving the card to Taken, or paging away and back.
This was carried from slice 5.

Proof: mounted `launches/selected-taken-kept-start.spec.ts` for offers,
descriptions, card answer, and a named 390 px trigger. The maintained
`board-paging-launch-dialog.spec.ts` goes through the real row and keeps
the Board view. Move the Taken trigger in `agent-launch-start-taken.spec.ts`
and the kept-start case in `agent-launch-base-ci.spec.ts` through the E2E
page object. Keep the real same-workspace, one-claim and CI-bypass
assertions. Assert the card has no Start execution control.

Delivered: `SelectedKeptStart.tsx` is the row's kept start. It is gated
and described by `storyStartGate.ts`, which the card shares, so the card's
unread-evidence cases also prove the row gate; the frame cannot produce a
kept start with unread evidence. The card keeps the answer, startup and
reason elements. Row buttons render through `DashboardActionButton`. The
mounted frame gained `waitForChange` for accepted launches. The row shows
the "Started here, no session yet" note as the button's description
rather than a tooltip. Final runs: whole dashboard-frontend group, 19 E2E
kept-start and Taken start cases.

### 7. Follow up on the selected Taken story

Type: Behavior
Status: done
Estimate: 12 active minutes

Move the whole-story Follow up to the row when eligible. A reopenable
retained Done session still withholds it. On loss of that access, the
selected story's control opens the same dialog and sends the same Taken
source. A session-specific Follow up keeps its own context and control.
Keep startup protection and the follow-up dialog's launch and terminal
handoffs.

Proof: extend the mounted Follow up availability coverage at the real
selected-story boundary, including 390 px activation, change of selection,
and absence of the whole-story button on the card. The maintained
`agent-launch-follow-up-session.spec.ts` presses each scope's own control
and observes the retained `storyIdentity`, Taken context and new session.
Session-level mounted cases retain their assertions.

Delivered: `SelectedStoryActions.tsx` shows the whole-story Follow up
after Start execution and Open terminal when `offersFollowUp` holds over
`storySessionsOf`. It is protected by the card's startup status, and the
card no longer offers it. A Taken story with no retained sessions offers
Follow up, as the card did before. Sibling row actions need distinct
React keys: a shared story key left a stale Start execution after a kept
start, which only `agent-launch-start-taken` caught. E2E page objects for
the row live in `dashboard/test-support/selectedStoryActions.ts`. Final
runs: whole dashboard-frontend group, 20 kept-start and Follow up E2E
cases, and 80 of 81 Follow up, attention and terminal E2E cases before
the key fix, with the remaining case passing after it.

## Proof and local gate

Run from the checkout root. Run long checks on a fully awake Mac on AC
under `caffeinate -s -i` per [AGENTS.md](../../../AGENTS.md). Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
for test failures and carry the link into any delegation or repair handoff.
A delegated focused proof begins with `npm run --silent lint -- --authored &&`.
Apply MakeMe and the selected page-object rules before test edits. Keep
the default test timeouts.

Preparation baselines passed 15 mounted cases and 6 E2E cases with these
commands (shell line wraps are for readability):

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:dashboard:frontend -- '(follow-up-availability|board-paging-launch-dialog|dashboard-actions-start-session)\.spec\.ts$' --reporter=line
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run test:e2e -- --workers=1 --reporter=line \
  launches/agent-launch-start-taken.spec.ts launches/agent-launch-base-ci.spec.ts \
  launches/agent-launch-follow-up-session.spec.ts navigation/side-panel-terminal-continuity.spec.ts
```

The local execution gate adds the new selected-story mounted cases and the
affected mounted, E2E and layout readers from the consumer trace to these
focused checks. Also run `npm run typecheck:dashboard` and
`npx tsc --noEmit -p e2e` for changed UI contracts and page objects. Run
the post-change refactor on each slice before publication. Hosted CI runs
the full groups.

| Seed example | Owning slices | Observation |
| --- | --- | --- |
| 1. Newest attachable open session and secondary entry access | 2, 4 | Exact shown host/session, entry stays present, other session's entry still opens it |
| 2. Selection changes while open, Close preserves selection and returns focus where applicable | 2, 3 | Real selection and panel state in the mounted frame, attachment and focus behavior in changed journeys |
| 3. Kept Start, same workspace, existing gating and card answers | 5, 6 | Mounted descriptions, dialog and card state, E2E same workspace and persisted result |
| 4. Whole-story and session Follow up | 7 | Mounted availability plus E2E context and resulting session |
| 5. Responsive named icons activate existing destinations | 2, 6, 7 | Mounted 390 px layout and activation for each moved action |

## Preparation review

Slice-plan refinement separated the launch consumers from the existing
session consumers. Slice 1 groups the launch page-object operations and
slice 2 moves that operation with the new row action. Slice 3 prepares the
existing-session callers while both buttons work and slice 4 removes the
duplicate. This limits each test change to the interface its journey
actually uses. The kept start and Follow up have separate proof loops
because they preserve different prerequisites and launch requests.

The current terminal, its duplicate's consumers, the launch
synchronization issue and the preserved session-specific access have
observations in the [consumer evidence](terminal-consumers.md). Slice 3
owns the observed synchronization repair. The duplicate is an interim
trade-off with a named removal. No remaining slice-specific concern was
identified after that review.

## Execution complete

Product advice:

- Reconcile the Selected story actions with the Backlog (plan 904) and
  Review changes (plan 899) siblings so each concept keeps one owner. The
  Backlog branch creates its own `SelectedStoryActions.tsx`,
  `storyStartGate.ts`, launch handoff, reason ids and row layout. The
  Review changes branch has a third row layout and builds the button markup
  that `DashboardAction` now owns. The second story to land adopts the
  first one's owners. The correction
  [SEED-416#share-startup-protection-with-the-selected-story-actions](../912-share-startup-protection-with-the-selected-story-actions/PLAN.md)
  moves onto the Backlog owners if that sibling lands first.
- Decide whether the row's kept Start shows "Started here, no session
  yet" visibly. It is now only the button's description, while the Backlog
  sibling shows its notes. Showing it here too keeps the wording
  consistent.
- Settle the group's order and alignment once during that reconciliation.
  The mockup puts Open terminal before Start execution, after Review
  changes on the left, while both siblings and this branch right-align the
  group.
- SEED-416 keeps its backlog place; no priority change.
