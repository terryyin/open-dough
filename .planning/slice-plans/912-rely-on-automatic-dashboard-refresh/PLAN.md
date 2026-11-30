# Rely on automatic Dashboard refresh

**Identity:** SEED-416#rely-on-automatic-dashboard-refresh

**Source:** [Rely on automatic Dashboard refresh](../../seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#rely-on-automatic-dashboard-refresh)

## Goal and scope

A developer relies on the Board's automatic checks and reads the project
row's **Checked** time; the row no longer offers **Refresh**. The
[approved toolbar mockup](../../seeds/SEED-416-dashboard-toolbar/dashboard-action-toolbar.html)
keeps the Checked time beside Near-future direction with no Refresh.

Remove only the Board's manual path: the `IconButton` and its `checking` and
`refresh` props in [ProjectActions](../../../dashboard/src/ProjectActions.tsx),
the `refresh` wiring in
[ConfiguredDashboard](../../../dashboard/src/ConfiguredDashboard.tsx) and
[configuredDashboardContent](../../../dashboard/src/configuredDashboardContent.tsx),
the `by: "refresh"` parameter of `readAfresh` in
[publishedObservation](../../../dashboard/src/publishedObservation.ts) and the
Refresh exemption in `blocksFreshRead` in
[limitRecovery](../../../dashboard/src/limitRecovery.ts), plus proof, page-object
helpers, CSS and comments whose only subject is pressing the Board's Refresh.

Exclusions: the Review comparison's Refresh, System settings Usage's Refresh,
any server route (the fresh read is shared with launch reconciliation and the
story reference's Retry), moving the Checked time, and any new pending
indicator.

## Current decisions

- `readAfresh` stays for launch reconciliation
  ([startupReconciliation](../../../dashboard/src/startupReconciliation.ts)),
  startup recoveries and **Retry story reference**; with no Refresh caller it
  takes no argument, and `blocksFreshRead` blocks on withheld, a standing
  limit, or a pending transient recovery, with no exemption.
- The aborted-check guard in
  [revisionCheckSchedule](../../../dashboard/src/revisionCheckSchedule.ts)
  (`if (checking.signal.aborted) return;` on both settlements) stays: any
  fresh or recovery read unsettles reads, which cleans up the check effect
  and aborts a check in flight. Its only discriminating proof today is the
  second case of `e2e/observation/board-refresh-recovery.spec.ts`, which
  drives the race by pressing Refresh
  ([ODF-525](../../../docs/maintainer/findings/ODF-525.md)). Slice 1 moves
  that proof onto a remaining trigger before slice 2 deletes the spec.
- The other Refresh-driven observations are already owned elsewhere:
  origin failure keeping A and its Checked time beside the alert, then a
  later check publishing B, by
  `e2e/observation/auto-refresh-recovery.spec.ts` case 1; a confirmation that
  cannot be saved, by `dashboard/frontend-tests/observation/published-work-confirmation.spec.ts`;
  newly published main appearing without action, by
  `e2e/observation/auto-refresh.spec.ts` and `revision-stream.spec.ts`.
  `board-refresh-unchanged.spec.ts` proves only pressing Refresh twice.
- North Star [shared published Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads):
  the Board keeps its confirmation time and last readable view on failure
  through the automatic check; Review's Refresh is untouched. Follow
  [directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [Vitest and Playwright boundaries](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  for slice 1's proof.

## Decisive premises

Observed in the owned worktree at `751c405ac`, macOS on AC, Node 24.21.0,
Chromium, 30 November 2026, load average 7–11. Scratch edits were reverted.

| Premise and consumer | Observation and result |
| --- | --- |
| The mounted readers of the Board's Refresh are known. | Scratch removal of the `IconButton` in `ProjectActions.tsx`, then `npm run --silent test:dashboard:frontend` (whole group): 2 failed, 1000 passed of 343 files. Failing: `dashboard-actions-start-session.spec.ts:109` (row keeps Refresh) and `accessible-board-keyboard.spec.ts:50` (keyboard order lists Refresh). `ad-hoc-start-session-answer.spec.ts` mounts `ProjectActions` with the props and passed. |
| The E2E readers of the Board's Refresh are known. | Same scratch, `npm run --silent test:e2e -- e2e/observation e2e/stories/direction-disclosure.spec.ts`: failures from the change were the 3 Refresh cases (`board-refresh-recovery` ×2, `board-refresh-unchanged`), `auto-refresh-recovery.spec.ts:78` and `read-failure.spec.ts:134,159`, all through `expectSnapshotButtons` in `dashboard/test-support/snapshotButtons.ts` counting `button("Refresh")`. `direction-disclosure` passed. Other E2E matches for `Checked ` outside these folders go through `passTimeUntilChecked` (automatic) and do not reach the button. |
| A remaining trigger can drive the late-check race. | **Settled by slice 1.** **Retry story reference** drives it in the Board frame mount: `dashboard/frontend-tests/navigation/late-revision-check.spec.ts` holds a check naming B, Retry reads C, then the released check leaves C and C's Checked time. With both `checking.signal.aborted` guards replaced by `if (false)` the case failed (read at b2b2b2b, Story C no longer listed); reverted. |

Known pre-existing failure: `e2e/observation/revision-stream.spec.ts:116`
("seven pages of one context…") failed alone at the unchanged base, with the
scratch reverted (`expect(passed).toBeLessThanOrEqual(20_000)`, received
25000–28000), at load ≈7–8. Recent `main` CI is green. Under the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
this attribution is no exemption: the executor diagnoses and repairs it.

## Ordered slices

### 1. The late-check guard is proven without the Board's Refresh

Type: Structure
Status: done
Estimate: 15 active minutes

Internal change: add a mounted case that holds an automatic check that will
name B, starts a read through a remaining trigger (a launch reconciliation or
recovery read, or **Retry story reference**), publishes C from that read,
then releases the check and observes C and its Checked time kept. Prefer the
Board frame mount with typed `revisionCheck`; extend the delivery harness only
if it can ask a held check. External behavior is unchanged. Enables slice 2,
which deletes the only current proof.

This is the early probe for the open premise above. If no remaining trigger
can drive the race in a mounted or E2E case, stop before slice 2 and replan.

Proof: the new case passes, and fails with `if (checking.signal.aborted)`
replaced by `if (false)` at both settlements of `revisionCheckSchedule.ts`
(record that scratch run and revert it).

Accepted proof: the new case and its consumers (`dashboard-connection-logo`,
`story-reference-identity`, `-navigation`, `-recovery`) pass under the focused
`test:dashboard:frontend` run; the scratch guard removal fails the new case,
rechecked after the refactor moved held-check handling into
`holdRevisionChecks` in `revision-check-delivery.ts`.

### 2. The project row relies on automatic checks without Refresh

Type: Behavior
Status: done
Estimate: 15 active minutes

Behavior: a Board showing A with a Checked time → automatic checks run (A
unchanged, origin moves to B, origin fails then recovers) → the row shows the
later Checked time or B, keeps A and its time beside the failure alert, and
offers no Refresh; keyboard focus moves from the direction to the badge
legend and then the columns.

Remove the manual path named in Goal and scope. Delete
`e2e/observation/board-refresh-recovery.spec.ts`,
`e2e/observation/board-refresh-unchanged.spec.ts` and the Refresh helpers in
`dashboard/test-support/boardRefreshPage.ts` (`pressBoardRefresh`,
`expectBoardCheckPending`, `expectBoardConfirmedAfter`,
`expectBoardRefreshFailed`, `expectNoBoardFailure`), keeping `boardConfirmedAt`
for its automatic readers; rename the module only if the remainder names
another responsibility. Update `snapshotButtons.ts` to count no Board
Refresh, `accessible-board-keyboard.spec.ts`'s order,
`dashboard-actions-start-session.spec.ts:109` to keep direction and Checked
time with no Refresh, `ad-hoc-start-session-answer.spec.ts`'s props, and the
comments in `dashboardParts.ts` and `project-actions.css`.

Proof: the updated mounted readers fail on trunk and pass; the readers in the
proof table below pass.

Accepted proof: the updated `accessible-board-keyboard` and
`dashboard-actions-start-session` readers failed with `ProjectActions.tsx`
restored from `609c0908e` and pass; the whole mounted group (344 files, 1003
tests) and the E2E selection plus `e2e/launches/agent-launch-ad-hoc-problems.spec.ts`
passed with both typechecks. `boardRefreshPage.ts` became
`boardConfirmationPage.ts` (only `boardConfirmedAt` remains), and the refactor
turned `blocksFreshRead` into the boolean `freshReadBlocked`. Under the failure
policy, two flakes failing at the unchanged base were repaired:
`revision-stream.spec.ts` measures each checker once its own check is
answered (`untilPageRequestsAnswered`), and `revision-stream-return.spec.ts`
holds later checks before hiding the page (unrepaired 3/5 and 4/10 failures;
repaired 5/5 and 10/10 at load 10–21).

## Proof and local gate

Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
and carry it into delegation or repair. Apply the selected MakeMe and
page-object conventions before test edits. A delegated focused command begins
with `npm run --silent lint -- --authored &&`. Keep default test timeouts.
Run long commands from a fully awake Mac on AC under `caffeinate -s -i`
per [AGENTS.md](../../../AGENTS.md). Run `npm ci` first if the worktree's
`node_modules/.bin/vite` is missing (it was at preparation).

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:dashboard:frontend
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR \
  npm run --silent test:e2e -- e2e/observation e2e/stories/direction-disclosure.spec.ts
```

The whole mounted group took about 4 minutes and the E2E selection 4.5
minutes at preparation. The mounted group is the
local check because rendered-row readers (control counts, keyboard order)
are not found by name. The E2E selection covers every reader the scratch
removal reached. Re-run the installed consumer trace on each actual diff with
`--term pressBoardRefresh --term boardRefreshPage --term 'button("Refresh")'
--term snapshotButtons --term blocksFreshRead --term readAfresh`. Run
`npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e`. Apply
post-change refactoring before publication. Hosted CI owns the full groups.

| Seed example | Owner | Observation |
| --- | --- | --- |
| 1. Unchanged A gets a later Checked time; no Refresh; keyboard order | 2 | `auto-refresh.spec.ts`, updated `accessible-board-keyboard` and `dashboard-actions-start-session` mounted cases, `expectSnapshotButtons` readers |
| 2. Origin moves to B and appears without action | 2 (reused) | `auto-refresh.spec.ts`, `revision-stream.spec.ts` |
| 3. Failed check keeps A and its time, later check publishes B | 2 (reused) | `auto-refresh-recovery.spec.ts` case 1; `published-work-confirmation.spec.ts` for an unsaved confirmation |
| 4. Review comparison and System settings Usage keep their Refresh | 2 | Unchanged `intent-story-compare-page.ts` and `system-settings-usage-*` readers in the mounted group |
| Late check cannot replace a newer read | 1 | New mounted case, discriminated by removing the guard |

## Preparation review

Refinement was not needed: the probe slice isolates the one unsettled proof
premise and the removal is one cohesive outcome with its proof. No other
slice-specific concern remained after the scratch runs.

## Execution complete

Product advice: no change. The row now relies on automatic checks as the
story intended; the North Star's shared-refresh topic still holds through
Review's Refresh. Process review is deferred into wrap-up with the Intent
Coverage check, since this work removed and relocated tests.
