# Merge contained Cursor session journeys

**Identity:** SEED-478#merge-contained-cursor-session-journeys

**Source:** [Merge contained Cursor session journeys](../../seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#merge-contained-cursor-session-journeys)

## Goal and scope

Developers waiting on the E2E Test group's sessions shards get the same
Cursor session coverage with five fewer cases and a shorter resize case. The
seed's estimate is about 40 CI case seconds; it is unmeasured, so keep only
savings that survive the per-slice proof. Each removed or merged rule keeps
a discriminating survivor, each otherwise unique observation moves into its
receiving case, and no new support wrapper, product change, timeout or shard
change is made. The other SEED-478 families, shared waits, the other Cursor
session cases (scoped continuation, recovery variants, trust screen,
terminal Mark as done, narrow-window held row) and any new Dashboard
Frontend divider case are excluded.

Apply the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout. Local gate: run long macOS checks from a fully awake machine on
AC power under `caffeinate -s -i` (AGENTS.md); check `pmset -g batt` and
`uptime` before launch. Run focused proof only, never every group: the
changes affect these spec families and their selectors; CI runs the complete
groups after publication.

## Architecture and PFE

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  every receiving case reuses existing support (`expectContinuationWithoutScope`,
  `keyboardWithin`, `split.dragDivider`, `projectedSessions`, the held-row
  and `markLocallyDone` helpers). Nothing new is added; support that loses
  its last caller (the `cancelled-follow-up` fake screen) is removed after
  checking all callers.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  retained journeys keep their action and observation order; no new sleeps,
  fixed waits or widened deadlines.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  and [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md):
  held-screen classification and alerting already have Dashboard Backend
  owners; Playwright keeps the page-to-runner wiring.

## Evidence and decisive premises

Candidate seconds come from CI run 48241987106, cited by the shared seed
(read at `c05622808`); they are not measured savings. All observations
below were made 2026-12-11 on this checkout (HEAD `a96550ef6`; the seed is
the only tracked edit), local macOS on AC power, Node v24.21.0, load 6.6
before the first launch, two Playwright workers. `npm ci --offline
--no-audit --no-fund` installed checkout-local dependencies. Every scratch
edit was reverted (`git status` clean apart from the seed). BT is
`dashboard/backend-tests`; all E2E specs are under `e2e/sessions/`.

| Premise | Consuming operation and observed result |
| --- | --- |
| The seven specs holding the candidates and their receivers replay green here. | `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:e2e -- --reporter=line --workers=2 sessions/agent-session-cursor.spec.ts sessions/cursor-session-scope-continuation.spec.ts sessions/cursor-session-recovery.spec.ts sessions/cursor-sessions-sidebar-resize-lasting.spec.ts sessions/cursor-sessions-sidebar-navigation.spec.ts sessions/cursor-runner-sessions.spec.ts sessions/agent-session-cursor-done.spec.ts`: 27 passed in 56.4 s. |
| The cancelled-follow-up journey's rule has discriminating survivors. | `npm run --silent test:dashboard:backend -- backend-tests/sessions/cursor-session-classification.spec.ts backend-tests/sessions/cursor-session-alerts.spec.ts`: 15 passed. With `cursorSessionLabel` in `dashboard/server/hosts/cursor/idleScreen.ts` scratch-changed to `showsFollowUpPrompt(screen) && !screen.includes("Cancelled")`, `cursor-session-classification.spec.ts:39` and `cursor-session-alerts.spec.ts:169` failed ("waiting for an answer" read where the follow-up prompt belongs); 13 others passed. |
| The settle case can carry the held waiting journey's unique observation. | Scratch added to `agent-session-cursor.spec.ts`'s settle case, after its first `expectNormalizedReading`, a `projectedSessions` check of `{kind: "available", availability: "loaded", activity: "waiting", waitingFor: cursorQuestion}`: control green (7.4 s). With the `waitingFor` spread removed from `available` in `dashboard/server/hosts/cursor/sessions.ts` the same case failed, at its existing reading (`Needs input` without the question) before reaching the new check. The state check stays as the moved observation; the reading assertion discriminates the fault. |
| A Default recovery's no-scope check fits the first recovery case and discriminates. | Scratch added `expectContinuationWithoutScope(record, cursor, resumed)` to `cursor-session-recovery.spec.ts` "Recover on the idle composer…" after the `sessionId` check. With `scope.kind === "ready" ? scope.environment : undefined` in `dashboard/server/hosts/cursor/runnerKeep.ts` scratch-changed to a stray `CURSOR_CONFIG_DIR`, the merged case failed at `cursorScopeAssertions.ts:85` (expected the shared dir, received `/tmp/stray-scope`), and the standalone `cursor-session-scope-continuation.spec.ts:218` failed identically; the merged control passed (12.2 s). |
| The wide held-row's unique observations fit the working held-row iteration and discriminate. | Scratch added to `cursor-runner-sessions.spec.ts`'s working iteration, after the terminal text check: `keyboardWithin(shownTerminal)`, sidebar visible, `header` `aria-expanded` true, `entries` count 1. Control passed (7.2 s). With `closeOverPage` in `dashboard/src/SessionsSidebar.tsx` scratch-changed to close regardless of `liesOverPage`, the merged case failed at the sidebar-visible check (line 89) and the standalone wide case at its own (line 78). |
| The card Mark-as-done's unique checks fit the later Stop case and discriminate. | Scratch added, before `markLocallyDone` in `agent-session-cursor-done.spec.ts`'s "later observed still held/working" case, the held client's signals and the native call count, and after it `doneProblem` undefined plus both unchanged. Control passed (8.8 s). A scratch `doneProblem: "scratch fault"` option in `acknowledgeDoneLocally` (`dashboard/server/doneSessionRecord.ts`) failed it at `doneProblem` (line 114). A scratch `host.stop` call before `acknowledgeDoneLocally` in `dashboard/server/doneMarks.ts` failed it at the unchanged-signals check (line 115, received SIGHUP). Faulting `finishNativeDone.ts` did not fail it: a local Done never reaches it, so that file is the wrong place for this rule's fault. |
| The lasting-resize loop's observations are held by surviving steps. | With `dragDivider(-2000)` replacing `keyDivider("ArrowUp", 40)` and the bound loop deleted, control passed (5.7 s). Two scratch CSS faults failed both the original and the trimmed case identically: the Running Cursor track's floor set to `0px` in `dashboard/src/sessions-sidebar.css` failed at `toBeCloseTo(floor)` (line 72, received 87.6 for 128); a `min-width: 600px` on `.running-cursor-sessions ul` failed the trimmed case at its `expectEveryControlReachable` step and `cursor-sessions-sidebar-layout.spec.ts:42` at its width check. No plausible fault was found that only the top/bottom-bound 320×256 steps catch; that remainder is unverified and is the reason this slice is last and droppable. |
| The `cancelled-follow-up` fake screen has no other caller. | `rg cancelled-follow-up` finds only `agent-session-cursor.spec.ts:163`, `dashboard/test-support/support/fakeCursorScreen.ts:18` and `dashboard/test-support/fixtures/fake-cursor-attach:34`; the BT cases build their screens inline. |
| Selectors and stale references. | `rg` for the six removed or changed titles and the four affected stems finds only comments: `cursor-session-scope-noninterference.spec.ts:6,115` and `cursor-sessions-sidebar-layout.spec.ts:8` name specs that stay. No CI or runner selector names a removed title. |

## Method and savings

- Count the selected Playwright cases before and after each slice (same
  files, `--list --reporter=list`); expected 27 now, 22 at the end. Check
  stems and removed titles across the repository, including runner and CI
  configuration, and repair stale comments that name a removed case.
- Work per slice: apply the merge first, run the receiving case green, run
  the slice's fault against the receiver and confirm the intended assertion
  fails, revert the fault, run the control, then delete the original. A
  fault that the merged receiver does not catch, or a merged case that does
  not fit the default timeout, keeps the original. Revert every scratch
  edit before any commit.
- Before changing tests apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  and [page objects](../../../.agents/skills/dough-page-objects/SKILL.md)
  (E2E enables both per `.planning/open-dough.json`); reuse
  [dashboardPage.ts](../../../dashboard/test-support/dashboardPage.ts) and
  the existing entries. Keep changed source files within 250 lines.
- Run the focused proof three consecutive times for every changed
  arrangement; otherwise once. Long commands run under
  `caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES`.
  The lint prefix below is literal in any delegated proof.
- Record before and after counts, retained and removed observations, and
  the fault and control results. Wrap-up compares published E2E case times
  with run 48241987106; it claims no total wall-time saving.

## Ordered slices

Slices are independent; each leaves its original journey intact when its
guard fails. Order is by confidence, so the last is the first to drop.

### 1. One held-screen journey proves waiting and its settle; the cancelled screen leaves

Type: Structure
Status: done

In `agent-session-cursor.spec.ts`, add the loaded waiting state check
(`waitingFor` with the question) to the settle case right after its first
reading, then delete the waiting and `cancelled-follow-up` entries of
`heldScreens`. The remaining `working` entry no longer needs a table:
collapse the loop into one test with the same assertions (reading,
`sessionState`, `agentCalls`, one attach). Remove the now unused
`CursorScreen` import and, after checking all callers, the
`cancelled-follow-up` member of `fakeCursorScreen.ts` and its fixture in
`fake-cursor-attach`. Ready-for-review wording stays proved by the
follow-up case at the top of the file; the cancelled history rule stays
proved by the two Backend survivors. Two cases removed, ~10 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- backend-tests/sessions/cursor-session-classification.spec.ts backend-tests/sessions/cursor-session-alerts.spec.ts && npm run --silent test:e2e -- sessions/agent-session-cursor.spec.ts`

### 2. Recovering a Default session proves it carries no scope in the recovery case

Type: Structure
Status: done

In `cursor-session-recovery.spec.ts` "Recover on the idle composer…", call
`expectContinuationWithoutScope(record, cursor, resumed)` after the
`sessionId` check (narrow `record` the way the file already does for
`workspace`). Delete "a Default session's recovery carries no scope,
exactly as before" from `cursor-session-scope-continuation.spec.ts`, its
now unused import, and update that file's header comment to say the Default
case lives in the recovery spec. The three scoped cases stay. One case
removed, ~9 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/cursor-session-recovery.spec.ts sessions/cursor-session-scope-continuation.spec.ts`

### 3. The wide-window held row opens its terminal inside the working held-row case

Type: Structure
Status: done

In `cursor-runner-sessions.spec.ts`, after the working iteration's terminal
text check add `keyboardWithin(shownTerminal)`, sidebar visible, the
section header expanded and the session list's one entry; do it only for
the `working` screen (the waiting and trust iterations are unchanged).
Delete the wide variant of the held-row case in
`cursor-sessions-sidebar-navigation.spec.ts`, reduce its `name`/`size`
table to the narrow case (keeping its closed-sidebar branch) and drop the
imports that lose their last user. The project-expansion case stays. One
case removed, ~7 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/cursor-runner-sessions.spec.ts sessions/cursor-sessions-sidebar-navigation.spec.ts`

### 4. One Cursor card Mark-as-done journey proves local done, working and Stop

Type: Structure
Status: done

In `agent-session-cursor-done.spec.ts`, move the card case's observations
into the "later observed still held/working" case: Stop and Mark as done
offered before marking; the held client's signals and the native call count
captured before `markLocallyDone`; after it the Done wording without "could
not be stopped", `doneProblem` and `stopUnconfirmed` undefined, signals and
calls unchanged; then the existing Working, Stop and Stop-works steps. Delete
the first case and any import that loses its last user; the terminal case
stays. One case removed, ~6 s.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/agent-session-cursor-done.spec.ts`

### 5. The lasting-resize case reaches the top bound by one drag and drops the repeated bound loop

Type: Structure
Status: done

In `cursor-sessions-sidebar-resize-lasting.spec.ts`, replace
`keyDivider("ArrowUp", 40)` with `dragDivider(-2000)` (as
`cursor-sessions-sidebar-resize.spec.ts` does), keep the following
`ArrowDown` step so `chosen` is unchanged, and delete the top/bottom loop
with its imports. Keep the loop only if a fault is found that the trimmed
case and the layout spec miss; otherwise leave the 320×256 bound steps to
the layout spec's zoomed window and the in-case too-short step. No new
Dashboard Frontend divider case. Same case count, ~7–8 s from the case.

Proof: `npm run --silent lint -- --authored && npm run --silent test:e2e -- sessions/cursor-sessions-sidebar-resize-lasting.spec.ts sessions/cursor-sessions-sidebar-resize.spec.ts sessions/cursor-sessions-sidebar-layout.spec.ts`

## Planning review

Slice-plan refinement not needed: five independent, small proof loops, each
a cohesive merge or trim in one or two files with its own scratch fault, no
new production responsibility and no shared receiving case. No remaining
blocking concern: faults, receivers and controls are observed above. The
one unverified remainder is slice 5's top/bottom-bound 320×256 steps; the
plan bounds it by keeping the loop when a fault needs it, and it does not
block the other slices.

## Execution complete

Product advice: no change. The seven specs list 22 cases (27 before), each
merge was caught by its discriminating fault in the receiving case, and
slice 5's two further faults were each caught by the trimmed case and its
neighboring spec. Its Intent Coverage check then found a fault that all three
specs missed (a narrow, zoomed, too-short window losing the chosen split), so
the lasting-resize case gained one 320×256 step before its recovery step; the
same fault now fails that case at the recovery observation. The loop's
top/bottom bound values are still left to the resize spec's clamp and the
in-case too-short step. Process review is deferred into wrap-up.
