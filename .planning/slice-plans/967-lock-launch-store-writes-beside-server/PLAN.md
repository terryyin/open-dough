# Serialize test launch-record writes with a live Dashboard

**Identity:** SEED-413#lock-launch-store-writes-beside-server
**Source:** [Change launch records beside a running server under its lock](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#lock-launch-store-writes-beside-server)

## Goal and scope

Dashboard maintainers can change launch records during a journey and see the
change on the next read even if the server is settling a launch. Scope covers
test fixtures that write the same physical `agent-launches.json` after a
launch in a live Dashboard journey. Initial fixture seeding, typed in-memory
stores, deliberate filesystem fault injection, and runtime behavior are
outside this change.

## Current decisions

- Start with [the launch-store fixture](../../../dashboard/test-support/support/launchStore.ts)
  and trace callers, including indirect helpers and raw writes found through
  `launchStoreFile`, `agent-launches.json`, and `launchRecordsDocumentName`.
  For each candidate, locate its launch, mutation, and next observable read.
  A dashboard handle or an already open page alone does not establish a
  concurrent writer. Review the actual timeline and store used.
- [Reconciliation](../../../dashboard/server/landingSettlementRetention.ts)
  uses [the launch-record document](../../../dashboard/server/launchRecordDocument.ts),
  which uses [the machine JSON writer](../../../dashboard/server/machineJsonStore.ts).
  Reuse the same lock through the existing
  [machine-document fixture operations](../../../dashboard/test-support/support/machineDocument.ts).
  Use `changeKeptSessionsBesideServer` for field updates and
  `keepMoreLaunchRecordsBesideServer` for additions. For aggregate edits or
  removals, use `changeMachineDocument` with the transformation inside the
  lock. Use `keepMachineDocument` for an intentional JSON snapshot. Keep
  exact-byte fixture behavior where a reader actually depends on bytes.
  Production record mutations also apply retention, history, and lifecycle
  effects, so fixture changes use the existing fixture operations.
- One rule serves browser and backend callers. Serialize each post-launch
  write, read inside the lock when the change depends on the current contents,
  and await the write before opening, reloading, or continuing. Keep the
  stored record's other fields and other projects in partial changes.
- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  keeps this on the existing storage seam without a new test-support
  wrapper. [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows)
  keeps browser assertions on the action's normal observations without a
  sleep for reconciliation.
  [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  preserves the current proof boundaries. This follows
  [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  on targeted feedback and
  [ADR 0008](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
  on machine-local session evidence.

## Decisive premises

| Consuming operation | Observation and result | Limits |
| --- | --- | --- |
| Running Dashboard reconciles a Start while the fixture changes Done intent | [CI 46011428917 and the forced replay at `88810b6a9`](https://github.com/terryyin/open-dough/blob/88810b6a9c883d99ecf8e8f60ef697f6b525db7c/.planning/slice-plans/885-diagnose-dashboard-ci-probe-flakes/diagnosis-cursor-done-no-recover.md). The unlocked fixture lost `doneAt` in two of three forced runs. The locked fixture kept it in five of five. The repaired Cursor recovery journey passed 30 of 30 cases. | Evidence covers the same store writer and explains the original symptom. The cases edited by this plan get their own proof below. |
| Partial edits and snapshot writes use the same lock as a server rewrite | Node 24.21.0, `node --input-type=module` in the assigned worktree at `4a185c38d`, on a fresh temporary machine-home path for each variant. Held production `replaceMachineJson` after its authoritative read of schema-valid MakeMe launch records, issued the fixture write, then allowed the server replacement. `changeLaunchStore` exposed the fixture's Done time before release and lost it afterwards. `changeKeptSessionsBesideServer` preserved both the final Done time and the server's new request title, and kept the other project's record. `keepMachineDocument` installed exactly the intended replacement after the server writer finished. | The gate exercised the disk and lock boundary directly, with no runner or reconciliation timing assumptions. The browser placement and raw snapshot consumers have their own assertions. Temporary homes were removed. |
| Chromium reads the record after reopen, history selection, and reload | At `4a185c38d`, `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:e2e -- sessions/recently-done-sessions-sidebar-reopen.spec.ts sessions/agent-launch-retained-history.spec.ts launches/agent-launch-story-card-open-session.spec.ts sessions/cursor-sessions-sidebar-resize.spec.ts --workers=1` passed all six cases. The runners reached the assertions after the fixture writes, including the story-card reload. | Baseline feedback. The controlled storage ordering supplies discrimination for the race. |
| The backend Continue cases distinguish disk seeding from the typed race fixture | At `4a185c38d`, `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES caffeinate -s -i npm run --silent test:dashboard:backend -- agent-launch-follow-up-selection.spec.ts agent-launch-follow-up-published-sessions.spec.ts agent-launch-own-record-continuation-race.spec.ts --workers=1` passed all six cases. The follow-up specs remove a real stored record before Continue. The typed race injects records through `continuationRaceFixture.ts` and compares the owner's kept attempts and records. | A baseline pass establishes the continuing behavior. It does not discriminate locked fixture writes under contention. |

## Ordered slices

### 1. Keep live session edits and additions through reconciliation
Type: Behavior
Status: done

Behavior: after a live Start, the fixture marks the kept session Done or adds
retained sessions. The page can reopen the expected Done session or show the
added entries alongside the held session. A concurrent rewrite preserves both
its own changes and the fixture's targeted change.

Start with `recently-done-sessions-sidebar-reopen.spec.ts`,
`agent-launch-retained-history.spec.ts`, `runningCursorSessionsPage.ts` and
its `showCrowded` caller, then follow other live additions and partial edits,
including `capturedReviewChoices` in `oneShotReviewChoices.ts` and the legacy
first-input field update in `agent-launch-codex-creation.spec.ts`. When a case
only adds records, use the existing append operation instead of supplying a
whole document assembled from a previous read. Keep predicates scoped to the
intended session or project and await writes through callers.

Proof: drive the Recently done reopen, retained-history selection, crowded
sidebar, and one-shot review consumers of the migrated fixtures. Keep their
assertions on Done membership, terminal readiness, record selection and
existing entries. For one migrated Done path, hold the production machine
writer after it reads a valid launch record and before it replaces the
document. Attempt the fixture change, release the writer and await both.
The existing unlocked path must lose the fixture's change under the same
ordering. The locked path retains the Done time and the writer's distinct
update, and the next browser read shows the Done entry. Use a bounded scratch
observation if the existing scenario can carry this check without adding a
maintained timing fixture.

Learnings: the audit also migrated post-launch additions in
`agent-launch-claude-verification.spec.ts` (`recordHolding` after
`uncertainLaunch`), `recordScopeHistoryLandings` (now async, after
`resultToLand`'s real launch in five intent specs), and the `firstInput` edit
in `agent-launch-unconfirmed-input.spec.ts`. `keepRepeatLanding` runs before
any launch against `startLandedCiReader`, so it stays unlocked. The refactor
removed the unused unlocked `rewriteKeptCursor`. Remaining unlocked callers
are pre-launch seeding, slice 2's `retainedReport.save`, and slice 3's
`forgetLaunchSession`. The scratch ordering check reproduced the premise:
`changeLaunchStore` lost `doneAt`, and the locked change kept `doneAt`, the
writer's title and the other project.

### 2. Install intentional post-launch snapshots under the lock
Type: Behavior
Status: done

Behavior: after the page starts a session, a fixture deliberately replaces
the store's snapshot. The write waits for an in-flight server write and a
subsequent reload reads the intended snapshot.

Start with `agent-launch-story-card-open-session.spec.ts`. Inspect raw
snapshot paths such as `agent-launch-held-revision-after-action.spec.ts`
for exact text versus JSON semantics. Preserve a required snapshot's
record shape or bytes, including legacy fields. Leave deliberate
unreadable-store and filesystem fault cases outside the migration.

Proof: run the changed journeys through their next page read. The injected
story-card snapshot shows the expected session and available actions after
reload. Preserve the held-revision assertions if its writer changes.
Use the controlled writer ordering from slice 1 for
one migrated snapshot call to check that the replacement wins after the
server write and the reader sees a complete document.

Learnings: post-launch snapshots moved to `keepMachineDocument` in the
story-card, ad hoc Codex recovery, Claude own-record verification and
terminal avatar journeys. Own-record verification still compares exact bytes
because they equal `JSON.stringify(document)`. Held-revision, the 11
`retainedReport.save` callers and `saveObservations` seed without a live
launch, so they stay unlocked. The scratch check showed unlocked
`keepLaunchStore` replaced by the held server write, the locked snapshot
winning after it, and 389 complete reads across release. Refactor pass
skipped: the edits stayed in the subject specs using the plan's chosen
operation.

### 3. Keep backend Continue fixtures' removals through settlement
Type: Behavior
Status: done

Behavior: a backend journey starts a follow-up, then its fixture removes a
selected session from the real launch store. After any pending settlement,
Continue still uses the originally retained request evidence and the
removed session stays absent. An unrelated record remains available.

Use the two follow-up Continue consumers of `forgetLaunchSession` as the
first audit targets. Use the existing machine-document mutation with the
removal inside the lock and preserve the same selection. Delete a
superseded helper only after searching for callers. The
`agent-launch-own-record-continuation-race.spec.ts` records are supplied to
a typed in-memory fixture, so its attempt-lock proof stays at that boundary.
Inspect the Codex terminal fixture's real-store changes and other backend
hits for a writer following a launch before deciding they need migration.

Proof: observe the removed record and a kept neighbor in a read after the
write, plus the original Continue input and accepted outcome in both
follow-up journeys. Include any changed backend consumers from the audit.
Use the controlled storage ordering if a removal call would otherwise have
only a passing non-overlap proof.

Learnings: `forgetLaunchSession` now removes under the lock and both
follow-up specs await it and read the removed session absent and the
neighbor kept (`keptLaunchSessionIds`). The scratch check showed the
unlocked removal resurrected by the held writer and the locked removal
keeping both changes. The Codex terminal, retained-landing, token-index and
`landingRecordPersistence` writes have no write in flight, so they stay
unlocked. The refactor folded the locked helpers onto new private helpers
and added the reader `keptLaunchSessionIds`, which grew test support against
the cited North Star topic. Wrap-up restored the implementer's proven form,
with the specs reading `keptLaunchRecords` directly. The unlocked
`changeLaunchStore` remains for pre-launch seeding.

## Focused gates

Start each delegated command with `npm run --silent lint -- --authored &&`.
Follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
List and run the changed E2E specs and every journey consuming an edited
shared setup function using `npm run --silent test:e2e -- <selected specs>`.
For slice 3 start with the backend selection in the premise table and add
any proven affected consumers. Trace importers for an async signature change
and run check-only lint and the corresponding type checks
(`npm run typecheck:dashboard` and `npx tsc --noEmit -p e2e/tsconfig.json`
where their sources are affected). Use the
[test-entry selector](../../../.agents/skills/dough-execute-plan/references/test-entry-rules.md)
before editing each source or its fixture. For long macOS checks, verify AC
power with `pmset -g batt` and run from a fully awake machine under
`caffeinate -s -i` as required by [AGENTS.md](../../../AGENTS.md). The audit
and replay are local to the affected journeys. Hosted CI owns broad coverage.

## Plan review

Slice-plan refinement was unnecessary. Each slice closes a distinct
observable effect with its own focused proof. The slices reuse one
machine-document lock and this review identified no remaining sizing or
design concern.

## Execution complete

Product advice: no change. The story removed a test-fixture race without
altering product behavior or near-future priorities.
