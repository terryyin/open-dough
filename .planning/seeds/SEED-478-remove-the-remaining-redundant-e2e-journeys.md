---
id: SEED-478
status: active
planted: 2026-12-09
planted_during: SEED-477 wrap-up; discovery named more removable E2E cost than its eight slices reached
trigger_when: selected from the product backlog
scope: seven stories, one per family of E2E candidates
---

# SEED-478 — Remove the remaining redundant end-to-end journeys

Developers waiting on the E2E Test group lose about 250 s more of CI case
time that protects nothing extra. Plan 996 (SEED-477, 2026-12-09) removed
17 of 803 cases and one process per dashboard start; its six read-only
discovery passes named further journeys contained in a sibling or proved
at a lower layer, and waits that sit on Playwright's one-second retry
steps, which its eight slices did not reach. Each family below is one
small story.

Shared across the stories:

- Estimates are CI seconds from run 48241987106 and are unmeasured;
  survivor lines and fault places come from reading at `c05622808` and
  were never run.
- Plan 996's method holds: the fault runs against the survivor before a
  journey goes, and a survivor that stays green keeps the journey. Counts
  (cases, polls ending on a retry boundary) decide each change, because
  hosted run-to-run spread (shared cases ran 8–9% slower between two green
  runs that day) exceeds any one change.
- Out of scope for every story: the page's request waits and the first
  navigation's cold bundle load, which are live entries of
  `.planning/TEST-OPTIMIZATION-CANDIDATES.md`; Running Cursor sidebar
  sizing, which needs new Dashboard Frontend cases on that divider before
  any E2E case can go (about 55 s).
- `BT` is `dashboard/backend-tests`, `FT` is `dashboard/frontend-tests`.

<a id="remove-the-remaining-redundant-e2e-journeys"></a>

### Remove the redundant story review journeys

**Identity:** SEED-478#remove-the-remaining-redundant-e2e-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/998-remove-redundant-story-review-journeys/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"80b2ba015cc6c410f199c506c5e353c7213cbec4807e97a4e34d285f566ec9be","plan":"6e3a2343e0b98c4668da22e33524275e9da9126e49c5bd6b27549007c4e33822"}}
```

#### Goal

Developers waiting on the E2E Test group's review shard get the same
protection of Review changes about 50–60 s of CI case time sooner, from
fewer real journeys, each rule keeping one owner.

#### Scope

- Remove, merge or trim the review journeys listed under Candidates when
  the named survivor fails under the named scratch fault.
- Every review feature keeps at least one real E2E journey for its wiring:
  one-shot run choice, refresh, Story Branch landing, completed review,
  recently-done one-shot review, and review folders.
- A merged journey keeps every assertion of both sources that no survivor
  owns, and stays inside the default timeout or the source's own
  `test.setTimeout`.
- Scope limits: product code, the review page objects' public steps except
  where a removed journey leaves one without callers, and review support
  used only to build fixtures without a measured saving
  (`ordinaryJourneyCompletedHistory`'s fresh `new Date()`, the
  `nestedRepository` argument).

#### Key examples

- `story-review-one-shot-choice.spec.ts` is removed when
  `storyReviewLandedRun.ts` `reviewLandedRunsOf` dropping runs without a
  landing fails `review/story-review-one-shot-unavailable.spec.ts` and
  `BT/review/story-review-stored-runs.spec.ts`; if either stays green, the
  journey stays and the result is recorded.
- `story-review-story-branch-landed.spec.ts` becomes the first phase of
  `story-review-recorded-landing.spec.ts`, before its workspace retires,
  so one `landedStoryBranch` arrangement serves both.
- `story-review-one-shot-choice-races.spec.ts` keeps its held review and
  file responses but arranges its three runs with `storedReviewChoices`
  instead of three real native launches.
- `recently-done-one-shot-review.spec.ts`'s unfinished-attention case runs
  the full `inspectDelivered` once; the other two passes assert only that
  the review opens on the landed run's base and revision.

#### Candidates

- review/story-review-one-shot-choice-refresh.spec.ts cases 1,2 (6.9+8.0): remove, keep case 3 (l.132-147) as wiring. Survivors: BT/review/story-review-stored-runs.spec.ts (l.99-103,111-118,180-185); FT/intent/intent-story-compare-done.spec.ts (test at l.119, asserts ~141-148). Fault: dashboard/src/storyReviewLandedRun.ts preferredReviewRun prefer oldest captured -> stored-runs l.184/118 fail. If removing case 1, move `expectRunKeys([third, first, legacy])` (l.62) concern: see cand 2. Unused after: recoveredChoice.
- review/story-review-one-shot-choice.spec.ts (14.9, setTimeout 60s): remove (or rebuild on storedReviewChoices, ~5s). Survivors: FT compare-done l.48,83,106; BT stored-runs l.99-103; review/story-review-one-shot-unavailable.spec.ts l.37-55 (legacy gap); review/story-review-one-shot.spec.ts l.35-74. Fault: storyReviewLandedRun.ts reviewLandedRunsOf drop runs without landing -> one-shot-unavailable legacy case + stored-runs l.99 fail. Doubt: no survivor chooses a legacy run beside captured ones in the real page.
- review/story-review-story-branch-landed.spec.ts (13.8): merge into review/story-review-recorded-landing.spec.ts (both pay landedStoryBranch, setTimeout 90s) as first phase before workspace retirement (l.61-62). ~10s. Fault: dashboard/server/storyReview.ts historical default -> BT/review/story-review-historical-choice.spec.ts l.50 + recorded-landing l.78.
- review/story-review-completed-merge-edits.spec.ts (8.5): remove. Survivor: BT/review/story-review-completed-merge-edits.spec.ts l.131-179; page label: review/story-review-trunk-own-flagged.spec.ts l.24-35. Fault: stop marking conflict file mixed (includesTrunkFrom) -> BT l.152.
- review/recently-done-one-shot-review.spec.ts "unfinished attention session…" (18.8): inspectDelivered (l.45-122) runs 3x (l.213,221,230): keep one full pass, others assert only review opens + landed run base->revision. ~5s, high.
- review/story-review-one-shot-choice-races.spec.ts (18.2): replace capturedReviewChoices (3 real launches, l.32-37) with storedReviewChoices(dashboard, origin, ["first","second","third"]) (TS/support/storedReviewChoices.ts). ~5s.
- review/story-review-tree.spec.ts + story-review-tree-collapse.spec.ts: merge into one folders journey (~4s).
- review/story-review-completed.spec.ts (10.8): trim missing-capture tail l.115-149; survivor BT/review/story-review-historical-choice.spec.ts l.65-73. ~3s high.
- small: sessions/recently-done-published-sessions.spec.ts case 1 trim l.184-188 (~2s); story-review-offline l.89-92 (~1.5s); recently-done-sessions-review-cue-ad-hoc l.117-136 (~1.5s).

<a id="settle-e2e-waits-before-the-retry-back-off"></a>

### Settle E2E waits before the retry back-off

**Identity:** SEED-478#settle-e2e-waits-before-the-retry-back-off
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1001-settle-e2e-waits-before-the-retry-back-off/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"45bc5618de98c9bac150106db10f45c448e2fe0fc375b69fdd3689e4e5cf34bc","plan":"f5b8eebbd6fd4abc68fc9ab12eb9dc663e41032f99257fffe6e06df50c1f9357"}}
```

#### Goal

Developers waiting on the E2E Test group receive the same trustworthy
verdicts sooner. Remove avoidable startup settlement, polling back-off and
unused server cost, with about 35 CI case-seconds as the discovery estimate
rather than a guaranteed wall-time saving.

#### Scope

- Observe actual held origin pushes and accepted-attempt settlement on the
  responsive-start journeys instead of waiting through generic poll retries.
  Keep every intermediate-state observation before settling its attempt.
- End deliberately hung Claude verification launches once the fake has
  listed the session and reached its held state; shorten the fixture's
  owner-side slow-start threshold without changing the warning's displayed
  two-minute meaning.
- Avoid starting an unused dashboard server alongside a manually owned
  server in the five feedback-maintenance page cases. Preserve isolation,
  the explicit server lifecycle, fake GitHub and real page network guard.
- Match expensive native launch, session listing and Cursor runner polls to
  the observed cue; use actual accepted start settlement before asserting
  the quiet action row in completed ad-hoc starts. Keep the same actual
  page, kept-record, terminal, notice and absence assertions.
- Keep default test timeouts and existing individual test overrides.
  Keep faster alternatives only with comparable measurements and three
  consecutive focused passes after synchronization changes; a trial that
  offers no gain or loses protection is reverted.
- Scope limits: production code, global polling defaults, broad fixture
  redesign, test case/assertion removal (including the owner-side warning
  reload, whose non-owner second-server counterpart is not equivalent),
  page-request waits, first-navigation cold bundle work, and the other
  six stories. Already-fast polls need no change.

#### Key examples

- A real Take reaches a held origin hook; the responsive page still protects
  its story until release. After release the exact accepted attempt settles,
  and the original page-close/reopen case still observes reconciliation
  only on its new page, with a single launch and publication.
- A normal or one-shot Claude launch lists a session and hangs. End the
  harness's launch wait at that cue, observe uncertain, and Recheck records
  the session from the start's workspace rather than a same-named decoy.
  The one-shot variant retains its policy and publishes no Take. The owner
  warning case still warns once, stays protected across reload and launches
  once after release.
- A feedback-maintenance case navigates to the server it started; only that
  server boots. Its automatic launch and due-date/notification assertions
  remain, including after restart. The separate Settings stream case keeps
  its own normal dashboard fixture.
- When the runner keeps the expected Cursor session, the journey proceeds
  promptly without losing held-session identity or scope. After an accepted
  ad-hoc start settles the page independently shows quiet actions and the
  same session/terminal; held trust, waiting, confirmed/unconfirmed input
  and deliberately delayed initial reads still exercise their original state.

<a id="remove-redundant-start-recovery-journeys"></a>

### Remove redundant start recovery journeys

**Identity:** SEED-478#remove-redundant-start-recovery-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers waiting on the E2E Test group's launches shards stop paying
about 30 s of CI case time for start-recovery steps a sibling or a
Dashboard Backend case already proves.

#### Candidates

Paths under `e2e/launches/`.

- responsive-session-recovery-verification.spec.ts "Recheck records the session listed in the start's workspace, not one of the same name in the execution checkout" (12.3): merge into agent-launch-claude-verification.spec.ts case 1 (l.105-123): add decoy dashboard.claudeListsSession({ name, cwd: <execution checkout>, startedAt: Date.now() }) before Recheck (as its case 2 l.137-146) + assert kept start gone. Fault: claudeLaunchedSessions (dashboard/server/claudeHost.ts:35) match `project` too.
- feedback-maintenance-due-row.spec.ts case 1 (25.4): trim l.90-122 manual Start session segment and l.81-88 repeated page read (~7s, medium-low). Survivors BT due-admission l.194-201, 217-243.
- low: feedback-maintenance-launch restart segment l.89-101; reconciliation case 1 closing reload l.166-178.

<a id="remove-redundant-session-launch-journeys"></a>

### Remove redundant agent launch journeys in Sessions

**Identity:** SEED-478#remove-redundant-session-launch-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1000-remove-redundant-session-launch-journeys/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"74148e383ca5c0955846002c37a83499b19202985b2183db6215abfb477d06ff","plan":"4c2d377c3f0bbbc0dbca43ed52e14f1db51f3c6c8a5177a8bbf85890bc2dafdf"}}
```

#### Goal

Developers waiting on the E2E Test group's sessions shards stop paying
about 26–42 s of CI case time for agent-launch journeys in `e2e/sessions/`
that a sibling or a lower layer already proves.

#### Scope

- Remove or consolidate the named Done-question, Delete record, card
  membership and unavailable-Done journeys in Sessions. Trim repeated
  project/read, Codex-state and execution-completion assertions only where
  their surviving proof covers the same promise. The estimates are
  hypotheses, not a guarantee of wall-time savings.
- Keep each behavior's discriminating proof: a conditional removal needs
  a failing survivor under its scratch fault, then a green control; a merge
  keeps every otherwise unique observation. Keep a representative real
  page-to-server journey for each behavior. When a proposed survivor does
  not discriminate, find an equivalent proof within the slice or keep the
  candidate. Do not lose coverage to hit a time or case-count target.
- Preserve product behavior, real native-host substitutes, default timeouts
  (the existing individual 60 s override stays where needed), and shard
  layout. Test-only changes, including necessary lower-layer cases and
  obsolete support cleanup. Long local checks run with the machine awake on
  AC power under `caffeinate -s -i`.
- Scope limits: the other SEED-478 families and shared waits; leave the
  lower-confidence attention+attention-taken merger and the two-of-four
  recent-delete trim alone. The former combines independent attention
  transitions and the latter has distinct focus/column destinations.

#### Key examples

- A read unfinished report on an idle card asks about unfinished work;
  Keep open leaves the same report read. Transfer that step to the
  surviving question case instead of adding another launch; keep the
  no-report unavailable wording in the pure rule case. Completed-report
  Working/Needs input/Ready transitions and one-click Done still run on
  card and terminal.
- An unavailable entry offers Delete record and disappears from its card
  and sidebar after confirmation, without stopping the host. If the
  session became marked Done since the read of a completed story's card,
  it keeps its record there and leaves the sidebar; prove that specific
  state-known response on the mounted page before dropping the E2E
  variant. The real unknown-state deletion journey keeps its focus and
  store checks.
- When origin advances Queued → Preparing → Taken, the same sessions
  remain on their cards with the right Start actions, through reload at
  each transition. One arrangement replaces two. Published completion
  remains a separate journey. Its Done-history phase also keeps the
  unavailable session's rename explanation, retry and absent terminal;
  another real journey already proves the ordinary available Done action.
- Switching projects and reading an unanswered first session listing
  remain proved in the surviving project-switch and sidebar journeys,
  plus an identical-identity cross-project rule check. Trim only repeated
  observations; keep the independent retained-session layout checks.
- For the wide Codex state matrix, retain one full check plus a
  representative post-reload check, counts and later live transitions.
  A quiet Cursor execution completion keeps its terminal through a reload
  before explicit Done; a second identical reload need not repeat it.

<a id="remove-redundant-launch-dialog-variants"></a>

### Remove redundant launch dialog variants

**Identity:** SEED-478#remove-redundant-launch-dialog-variants
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers waiting on the E2E Test group's launches shards stop paying
about 45 s of CI case time for launch-dialog variants, mostly Codex model
and effort, that Dashboard Backend boundary or Frontend dialog cases
already prove.

#### Candidates

Paths under `e2e/launches/`.

- agent-launch-execution-checkout-warning.spec.ts: remove refinement tuple (l.41) (5.6s, medium). Survivors: execution variant (94,118,137,149); agent-launch-start-session-existing-changes.spec.ts:87; agent-launch-session-choices.spec.ts:79; BT/sessions/agent-launch-session-options.spec.ts l.131-132. Fault: dashboard/server/launchSessionPolicy.ts emit --auto-land for review landing -> BT fails.
- agent-launch-ad-hoc-attachments-codex.spec.ts (5.3s): merge into agent-launch-ad-hoc-attachments-continuation.spec.ts (add startsWith(`${text}\n\nAttached images:\n1. `) on turns[0]; l.70,80,94,97). Format: BT/launches/developer-part.spec.ts l.15-30.
- agent-launch-ad-hoc-problems.spec.ts: remove `refused` entry (l.40), keep untrusted + hang (5.1s, high). Survivors: untrusted sibling l.72-94; BT/launches/agent-launch-boundary.spec.ts l.172-193; FT/launches/ad-hoc-start-session-answer.spec.ts l.216-240. Fault: hosts/claude/launch.ts classify refused exit as folder-not-trusted -> BT fails.
- agent-launch-codex-stale-effort.spec.ts: remove (5.1s, medium). Survivors: BT/launches/agent-launch-codex-effort-boundary.spec.ts l.159-181; FT/launches/launch-host-catalog.spec.ts:13; e2e agent-launch-codex-model.spec.ts:171. Fault: admitLaunchSettings skip supported-effort check -> BT fails.
- agent-launch-codex-model.spec.ts: remove "ad-hoc chooses a discovered model before native creation" (5.0s). Survivors: same spec execution case l.84/129; BT codex-effort-boundary l.92-118; BT/launches/agent-launch-codex-model-boundary.spec.ts:141; FT launch-model-effort.spec.ts:73. Fault: omit model from thread/start params (dashboard/server/hosts/codex/).
- agent-launch-ad-hoc-codex.spec.ts: blank variant end after first reload (l.156-158) (~4.5s, low-medium; doubt: zero-turn done/reopen covered nowhere else).
- agent-launch-options-kept.spec.ts: merge two cases (~4.5s, medium; Cancel clears retained choices doubt).
- agent-launch-codex-effort.spec.ts: remove "effort-only ad hoc dialog uses the configured model while omitting model override" (4.0s, high). Survivor: BT codex-effort-boundary l.92-118,185-196. Fault: add configured model to thread/start when only effort asked -> BT l.110.
- agent-launch-story-card.spec.ts: remove phone touch submission (3.7s, medium-low).
- agent-launch-ad-hoc.spec.ts: remove "starting with an empty field sends no instruction" (3.5s, medium). Survivor BT model-boundary:150; fault dashboard/server/unattachedInput.ts.
- agent-launch-base-ci-unread.spec.ts merge (3s, low).
- Note: agent-launch-codex-recovery.spec.ts "a restarted Dashboard continues a Codex execution…" never touches the page (boundary mode) -> backend by placement rule.

<a id="merge-contained-cursor-session-journeys"></a>

### Merge contained Cursor session journeys

**Identity:** SEED-478#merge-contained-cursor-session-journeys
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers waiting on the E2E Test group's sessions shards stop paying
about 40 s of CI case time for Cursor session journeys contained in a
sibling or proved by a Dashboard Backend case.

#### Candidates

- sessions/agent-session-cursor.spec.ts: merge "held waiting screen: reads Needs input" (5.4) into the settle case at l.218 (move waitingFor state check l.185-188; same reading asserted l.224-228); remove "held cancelled-follow-up screen: reads Ready for review" (5.0): survivors BT/sessions/cursor-session-classification.spec.ts:39, BT/sessions/cursor-session-alerts.spec.ts:169 (l.182), page wording agent-session-cursor.spec.ts:50 (l.64). Fault: dashboard/server/hosts/cursor/idleScreen.ts cursorSessionLabel treat Cancelled history as not at follow-up prompt -> BT alerts.
- sessions/cursor-session-scope-continuation.spec.ts:218 "a Default session's recovery carries no scope" (9.2): merge into sessions/cursor-session-recovery.spec.ts:68 by adding expectContinuationWithoutScope(record, cursor, resumed) (resume args asserted l.98-103). Fault: dashboard/server/hosts/cursor/recoveryResume.ts cursorResumeKeepRequest pass scope env/--model without configScope.
- sessions/cursor-sessions-sidebar-resize-lasting.spec.ts:43 (19.0): drop loop l.103-131 (2x3.6s); replace keyDivider("ArrowUp", 40) l.61 with dragDivider(-2000). ~8.5s medium.
- sessions/cursor-sessions-sidebar-navigation.spec.ts "in a wide window…" (6.9): merge into cursor-runner-sessions.spec.ts:55 working case (add keyboardWithin(terminal), sidebar visible, header expanded, entries count 1).
- sessions/agent-session-cursor-done.spec.ts:41 (6.4): merge into case at l.101 (move signal/call-count checks l.66-70 and doneProblem undefined as step before Stop).

<a id="trim-the-production-watcher-chains"></a>

### Trim the production watcher chains

**Identity:** SEED-478#trim-the-production-watcher-chains
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers waiting on the E2E Test group's runtime shard stop paying about
12 s of CI case and hook time for production-watcher chain steps run in
sequence where they could overlap, or a retried build another layer
proves.

#### Candidates

- updates case 1 (22.8): e2e/runtime/productionUpdateJourney.ts:103-163; split startWatcherNativeCodex (dashboard/test-support/support/watcherNativeCodex.ts) so env (:41-56) returns before daemon("start") (:78); move "Start development" (:153-157) and daemon start after watcher start (:159-163). 3-5 s. Doubt: ensureCursorRunner start lock.
- browser launch after watcher spawn in beforeAll (~3 s per chain hook time; cold workers only): production-watcher.spec.ts:57-60; productionWatcherMachine.ts:85-88,142-148,153-155; production-watcher-failures.spec.ts:55-72,79-83; production-watcher-setup-lifetime.spec.ts:15.
- production-watcher-failures.spec.ts "after a failed build the same commit is retried until it builds" (5.7, medium): delete :103-112; remove fault-build before D published (before :192); :148 expects "WORKING A". Survivors: dashboard/backend-tests/runtime/production-watcher-policy.spec.ts :88-94; production-update-selection.spec.ts:54-61; e2e failures :152-160. Fault: dashboard/server/productionUpdates.mjs prepare() catch :60-62 add `if (selected) updates.activated(selected)` -> policy spec :90. Doubt: no case then shows a failed build later succeeding end to end.
- failures "an unexpectedly ended preview…" :221-225 start development alongside activation (1-1.5 s).
