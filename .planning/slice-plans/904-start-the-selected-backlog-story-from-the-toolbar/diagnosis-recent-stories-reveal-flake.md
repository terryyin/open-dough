# Diagnosis: recent-stories-reveal-flake

Story SEED-416#start-the-selected-backlog-story-from-the-toolbar, slice 9.
Failure policy: [failure-policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Signature

`dashboard/frontend-tests/navigation/recent-stories.spec.ts:50`: after
`selectCard(queued)`, pressing Recent stories opens no list
(`expected +0 to be 2` in `showsHistory`); failure screenshot shows the queued
card's detail open, i.e. `revealSelected` -> `navigation.follow` because the
card start was not `startIsReadable`. Failing screenshots: Board ~90 px higher.
Prior rate: 2 failures across ~14 runs (s9r-frontend whole group; one six-file run).

## Round 1

Instrument (temporary, `SCRATCH-DIAG` in dashboard/src/recentStoriesControl.tsx
`revealSelected`): card top, readable, action-row height/top, region scroll.

### Batch 1 (candidate, instrumented)
Hypothesis: under concurrent load the card start is unreadable at the bookmark
click because a layout above the Board (action row) or a residual scroll moved it;
the log will show which. Stopping count: 20 repeats of the spec with the
navigation folder running concurrently; stop at first failure or 20.
Load at start: see dx-r1-repeat.uptime.
Batch 1 did not run: `test:dashboard:frontend` rejects `--repeats`. Replaced by batch 2.

### Batch 2 (candidate, instrumented)
Mechanism hypothesis (from code): `openFromSessionsSidebar(taken)` starts a
`keepInView` keeper on the taken card; Close in the Side panel is excepted from
ending it; `clickStoryHeading` dispatches only `click` (no `pointerdown`), so
`untilOwnMove` never ends the keeper; selecting queued then shows the Selected
story actions group, the keeper's ResizeObserver re-runs `show()` and scrolls
for the taken card, moving the queued card out of the reading place. A real
pointer emits `pointerdown`, which ends keeping. Second instrument: log every
keeper `show()` (SCRATCH-DIAG in dashboard/src/pageMovement.ts).
Stopping count: 10 sequential runs of the spec while the navigation folder runs
concurrently; stop at 10. Look for keeper show lines after the second selectCard.

Batch 2 result: 9/9 passed so far (load rose 5 -> 27 with the concurrent
navigation runs); no reproduction. Instrument evidence from passing runs at the
line-50 bookmark presses: card top 334.4, readable true, action row height 82
(row top 69), Board region scrollTop 0. Keeper `show()` calls observed: the
taken card and the "Working Claude Code" session entry from
`openFromSessionsSidebar(taken)`; none after the second `selectCard(queued)`.
The keeper on the session entry stays alive across Close (Side panel moves are
excepted) and across `clickStoryHeading` (dispatches only `click`, no
`pointerdown`), so any later Board size change re-runs `show()`.

### Batch 3 (kind switch: forced injection)
Hypothesis: with the keeper alive after the synthetic heading click, a size
change of the Board row after selection re-scrolls the Board for the session
entry and leaves the queued card's start unreadable, producing the signature.
Injection (temporary, SCRATCH-DIAG in the spec): after the second
`selectCard(queued)`, change `.board-row` height by 1 px for two frames.
Stopping count: 1 run (deterministic injection); then 1 run with the fix.

Batch 3 result: 1 px growth for two frames: keeper `show()` re-ran for the
session entry but the Board could not scroll (scrollHeight 674 vs clientHeight
673); passed. Persistent 400 px growth (dx-r1-forced2.log, load 23.6): FAILED
with the signature (`expected +0 to be 2`). Keeper geometry: after the second
`selectCard(queued)` the session-entry keeper fired with region clientHeight
649 (the action row at 82 px shrinks the region 24 px from 673), scrolled the
Board to 402, queued card top -66.6, `readable` false; the bookmark then
revealed queued, leaving scrollTop 88 -- the "Board ~90 px higher" in the
failure screenshots. The natural Board barely fits (674 vs 673), so any small
post-selection growth lets the surviving keeper scroll.

Cause (confirmed by forced reproduction): test defect. `clickStoryHeading`
dispatches only `click`; a developer's click begins with `pointerdown`, which
`untilOwnMove` hears and which ends the earlier reveal's keeper. In the test the
keeper from `openFromSessionsSidebar(taken)` survives the selection and moves
the Board on the next layout change.

Fix: dashboard/frontend-tests/page-objects/storyActions.ts `clickStoryHeading`
dispatches `pointerdown`, `pointerup`, then `click` at the heading's point.

### Batch 4 (fix, same forced injection)
Hypothesis: with the press dispatched, the keeper ends at the selection click,
so the same 400 px growth leaves the queued card readable and the spec passes.
Stopping count: 1 run.

Batch 4 result: PASSED (dx-r1-forced-fixed.log, load 13.2); no keeper `show()`
after the selection click; queued card top 334.4, readable. Instrumentation
and injection removed (`git grep` finds the marker only in this record).

### Batch 5 (whole frontend group with the fix)
Hypothesis: the press in `clickStoryHeading` ends keepers for every
`selectStory`/`selectCard` user without changing other journeys; the group passes.
Stopping count: 1 run of `npm run test:dashboard:frontend`, plus
`npm run typecheck:dashboard`.

Batch 5 result (dx-r1-group.log, load 11.4): recent-stories passed; 1 failed,
996 passed: `story-reference-recovery.spec.ts:64` timed out on Retry. Alone
(dx-r1-recovery.log, load 3.0) it fails deterministically: its first step
`inspectionToggle(consumerCard)` selects the consumer by heading; with the
press now dispatched, `storyReferenceJourney` hears `pointerdown` and gives up
the missing-reference journey, removing the notice and its Retry. A developer
pressing that heading gets the same; the step reached a state only a press-less
click could. On trunk the card carried its own Inspect toggle, so no selection
was needed; this story moved Inspect to the action row. The step's observable
(the consumer's inspection stays usable during a reference journey) is proved
by `:126` "choosing another inspection during a pending reference keeps it",
which selects, presses Inspect and sees the consumer's detail. Change: drop
the unreachable step at `:66`. Decision for the coordinator to confirm.

### Batch 6
Hypothesis: with the step dropped, the recovery spec and the whole group pass.
Stopping count: 1 run of the whole frontend group plus typecheck.

Batch 6 result (dx-r1-group2.log, load 2.6 at start): lint, whole
`test:dashboard:frontend` (341 files, 997 tests passed) and
`npm run typecheck:dashboard` passed.

## Attribution

Base vs candidate: trunk 96e5335b4 selects with `element.click()` (also no
press), so the surviving keeper exists there too; the trigger is this story's
change: the Selected story actions group changes the action row height
(58 -> 82 px) and shrinks the Board region by 24 px, letting the surviving
keeper scroll a Board that otherwise barely fits (674 vs 673). No trunk
worktree run: the forced reproduction confirmed the cause directly.

## State

Round 1, cumulative active minutes 4.1. Cause confirmed and fixed; no
unrelated defects. Temporary edits all reverted. Remove this record at wrap-up.
