---
id: SEED-413
status: active
planted: 2026-11-19
planted_during: Terry aligned unit-test entry guidance around strongly typed backend handlers and narrow UI components, set the Architectural North Star to minimize test support, and started the dashboard unit-test renovation campaign
trigger_when: selected from the product backlog after the updated test-boundary release is installed
scope: three stories (one vertical pilot and two renovation epics decomposed by feature folder)
---

# SEED-413 — Renovate dashboard unit tests around directly testable production seams

## Why this matters

`dashboard/backend-tests/` (555 `.spec.ts` files), `dashboard/frontend-tests/`
(302 `.spec.ts` files), and `dashboard/test-support/` (~790 files alongside
~1,145 production files in `dashboard/src/` and `dashboard/server/`) grew
around two expensive entry habits:

- Backend unit specs start or mount HTTP servers (`startDashboardServer`,
  `adHocReview.ts`, `launchStore.ts`) because `dashboard/server/` mixes
  `node:http` (`URL`, `IncomingMessage`, `ServerResponse`) into domain
  admission and selection.
- Frontend unit specs mount `<App />` (`frontendApp.ts`, `mountedDashboard.ts`),
  triggering 8+ background endpoints and requiring whole-app route mini-servers
  (`frontendServiceSubstitutes.ts`, `frontend*Rule.ts`) and Node arrangement
  commands (`SEED-404`'s baseline at
  `986aad0f1:.planning/seeds/SEED-404-run-dashboard-frontend-checks-at-doughnut-speed.md`
  measured ~29 minutes locally at two workers, against Doughnut's 2,573
  narrow-component cases in 65 seconds).

The released and installed
[test boundary rule](../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#choose-the-test-boundary),
[architectural thinking guidance](../../.agents/skills/dough-slice-planning/references/architectural-thinking.md),
and [Architectural North Star](../NORTH-STAR.md) establish the target
direction:

- **Test support holds only data builders (MakeMe) and page objects** (plus rare
  minimal seam code strictly forced by a framework limitation); no new wrappers
  may be added to test support, and every change outside data builders and page
  objects only removes from it.
- **Plain Vitest runs unit tests; `@playwright/test` stays in `e2e/` only:**
  `dashboard/frontend-tests/` runs on plain Vitest + embedded headless Chromium
  (retiring `frontend.playwright.config.ts` and dual-runner glue in `scripts/test-frontend.mjs`), and
  `dashboard/backend-tests/` runs on plain Vitest in Node (retiring
  `backend.playwright.config.ts`).

## Alternatives and decision

Migrating 247 built-app frontend files to whole-`<App />` `mountAnsweredDashboard`
first (`SEED-404`) or piling layered settle helpers onto full-board mounts
(`DD-587`, `a3a734696`) adds test-support machinery and touches the suite
twice. Renovating all 857 unit-test files in one uninterrupted block would
stall product work.

Instead:

1. Run **one small vertical pilot family first** (`Story Notes`, folding in
   `SEED-407`'s ~100 ms/case target at `47cf696e5` without `DD-587`'s settle
   complexity) to prove the shared typed contract pattern between
   `dashboard/src/` and `dashboard/server/`, delete that family's `test-support`
   wrappers, and align `dashboard/backend-tests/README.md`,
   `dashboard/frontend-tests/README.md`, and `.planning/open-dough.json` so all
   subsequent stories follow the new architecture immediately.
2. Decompose **Backend Renovation** and **Frontend Renovation** by feature
   folder when reached, leading each family with its shared typed contract and
   backend handler seam so neither side invents throwaway adapters.

Assume the Open Dough release containing the updated test-boundary and
direct-mapping guidance is already published and installed in this repository;
do not spend story scope re-editing `Distribution/src/`. Judge speed, clarity,
and deleted `test-support` surface together under
[ADR 0010](../../docs/adrs/0010-definition-of-improvement-accepted.md).

## Story decomposition

<a id="done-capture-import-list-analysis"></a>

The Done capture import-list stories come from Terry’s 2026-11-20 reviews of
the Done capture family’s import lists. Terry accepted the first analysis and
its order; the addendum’s two stories were added at Terry’s request. The first,
SEED-413#split-done-mark-decision-from-store, is done, as is the second,
branch entry (SEED-413#split-branch-entry-proposal-from-store; recoverable at
`9969388`); the others are
[delivery observation](https://github.com/terryyin/open-dough/blob/24864be6360f87cc9fec3dc4333de5361de165eb/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#observe-done-deliveries-over-typed-records),
landing reports (completed; recoverable at `086faa5a:.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#decide-landings-over-typed-attempts-and-records`) and
launch flavors as MakeMe steps (completed; recoverable at `47af39ca6:.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#fold-done-capture-launches-into-makeme`).

- **Analysis (shared by the five stories, at `25f76e98d`).**
  - *Symptom.* 21 specs under `dashboard/backend-tests/review/` import from
    `support/doneCaptureCase.ts`. Most import the same verbs: `minutesAgo`
    (19 specs, 140 calls), `aCheckout` (19, 32), `work` (19, 67), `review`
    (18, 59), `keep` (16, 23), `markDone` (15, 53), `inWorktree` (8, 24),
    and `source` in 9. Many also import production store modules
    (`deleteRecord`, `changeSessionRecord`, `installRecordRemovalDispatch`,
    `keptRecords`) and Playwright-side helpers from
    `test-support/support/adHocReview.ts` (`sessionBranchPins`,
    `retireAdHocBranch`). `ad-hoc-session-branch-entry.spec.ts` still needs
    four spec-local helpers on top. Nearly every spec repeats the same
    script: checkout → launch record → `keep` in a stubbed HOME → dated
    `work` → `markDone` → `review`.
  - *Test design.* (1) The support module is loose procedures, not a model
    of the case: `checkout` and `record` are threaded separately through
    every call. (2) Data building is split across three layers:
    `anEstablishedSession`, `aDefaultLaunch`, `anIsolatedLaunch`,
    `aDeclaringLaunch` and `historyBeforeTheCase` are preset MakeMe chains
    living outside MakeMe. (3) Production actions run as setup: `markDone`
    and `identifyBranch` run the real capture even where the review is the
    topic. (4) The timeline is hidden: launch at 60 and Done at 10 are
    support defaults, while specs add their own `minutesAgo` literals around
    them.
  - *Production testability (the root cause).* (1) Writes go through an
    ambient store under `$HOME`, keyed by a source string:
    `setRecordDoneAt(sourceId, session, …)`, `recordSessionBranchEntry`,
    `changeSessionRecord` and `deleteRecord`. Hence `keep()` stubs HOME,
    and `review()` reads `keptRecords(source)` back, even though the review
    read already takes typed `KeptSessionState`
    (`server/storyReviewSessionAdmission.ts`). The read seam is typed; the
    write seams are not. (2) `setRecordDoneAt` (`server/recordDoneAt.ts`)
    does three jobs in one function: the record's state change (expected
    and automatic Done, disposition time), the Git capture of the branch
    result (`withBranchResultAtDone`), and persistence plus ref pinning
    (`keptWithDoneCapture`). Its `readAncestry` option exists only so
    `aHeldDone` can pause the Git read. (3) `recordSessionBranchEntry`
    (`server/sessionBranchEntry.ts`) has the same shape and asks for a whole
    `PublishedSource`, hence the `identifyBranch` wrapper. (4) The pin-ref
    layout lives in `server/launchRecordPins.ts`
    (`refs/open-dough/session-branch/${host}/${sessionId}/`), and
    `sessionBranchPins` copies it with the host hard-coded to `claude`.
    (5) `installRecordRemovalDispatch()` is a process-wide registration that
    retention and deletion specs must install. (6) Commit attribution
    (`madeSince`: reflog time at or after `launchedAt`) and run grouping in
    `server/sessionCommitsCapture.ts` are pure logic over log entries, but
    are reachable only through real repositories. As a result, all 21 specs
    are Git, file-store and ref integration tests. That is the cost behind
    the family's timeout margin.
  - *Decisions.* Split each write action into a typed decision and an
    effect-only shell, so only the adapter persists and pins. Review-topic
    cases compose Done and branch-entry state with MakeMe and call the typed
    review directly. A few cases keep each action as their topic. Order:
    this story (Done), then branch entry and the pin-ref query, then the
    launch flavors as MakeMe steps.
- **Addendum: delivery observation and publication (at `4fd00aed1`).**
  Terry's 2026-11-20 review of the closed
  SEED-413#arrange-done-ad-hoc-observation-and-publication found the same
  problem one layer further on. That story shortened the family's support
  overall, but added six backend-specific modules: `doneCaptureReview.ts`
  (26 specs), `adHocBranchRefs.ts` (12), `doneBranchObservation.ts` (4),
  `declaredPublisherBranch.ts` (3), `installedPublisher.ts` (3) and
  `reportedIsolatedBranch.ts` (1). Its specs import 5–9 support names from
  3–5 support modules beside the production store modules. Much of that
  support translates between typed cases and the machine stores, so the
  specs end up proving their own arrangement.
  - *Shared with these stories.* Every observation and publication case
    still runs `keep` and `markDone` in a stubbed HOME, and `review` reads
    `keptRecords(source)` back. `twoDoneBranchesMergedByHand`,
    `aDeclaredPublisherBranch` and `aReportedIsolatedBranch` are more preset
    MakeMe chains outside MakeMe. `landingPins` copies the
    `refs/open-dough/one-shot` layout as `sessionBranchPins` copies the
    session-branch one. The scopes below now name these.
  - *New write seams.* Two more production entries take a source string
    and read and write the ambient stores themselves.
    `captureObservedLandings` (`server/observedSessionLandings.ts`) reads
    `keptRecords`, decides each delivery and saves with
    `changeSessionRecord`. `handleLanding`
    (`server/launchLandingReporting.ts`) reads and replaces both the attempt
    store and the record store, and `branchLandingContext` writes reporting
    files under `machineDashboardPath`. That is why
    `aReportedIsolatedBranch` calls `replaceAttempts` and
    `writeLandingContext`, and why the lifecycle spec ages records through
    `changeLaunchStore(home, …)`.
  - *Test code that re-implements production.* `installedPublisher.ts`
    stubs global `fetch` with its own receiver. That receiver repeats the
    landing route table, method, origin and body admission that
    `submitLanding` owns. The publication cases therefore depend on a test
    copy of the wire admission.
  - *Decisions.* Apply the same split to the two new seams in
    [delivery observation](https://github.com/terryyin/open-dough/blob/24864be6360f87cc9fec3dc4333de5361de165eb/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#observe-done-deliveries-over-typed-records) and
    landing reports (completed; recoverable at `086faa5a:.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#decide-landings-over-typed-attempts-and-records`),
    after branch entry and before the launch flavors fold into MakeMe, so
    the fold covers the final builders.

<a id="lock-launch-store-writes-beside-server"></a>

### Change launch records beside a running server under its lock

**Identity:** SEED-413#lock-launch-store-writes-beside-server
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **Goal.** Dashboard maintainers get browser and backend specs that stop
  losing a record change they make while the dashboard server runs.
- **Scope.** A page's reconciliation rewrites `agent-launches.json` under the
  machine-document lock about a second after a start settles. A test that
  rewrites that store in place without the lock can lose its change. Audit
  test-side launch-store writes made after a page start beside a running
  server (`keepLaunchStore`, `changeLaunchStore`, `forgetLaunchSession`,
  `keepMoreLaunchRecords`, `keepLaunchRecords`), and route them through the
  lock. For example, make the unlocked read-modify-write helpers take the
  lock, as `changeKeptSessionsBesideServer` and
  `keepMoreLaunchRecordsBesideServer` already do. Writes made before the
  server or page starts stay as they are.
- **Evidence.** CI run `46011428917` failed
  `e2e/sessions/cursor-session-recovery.spec.ts:166` this way. The forced
  experiment lost `doneAt` in 2 of 3 runs with the unlocked write and in 0
  of 5 with the locked write. Representatives to audit first:
  `e2e/sessions/recently-done-sessions-sidebar-reopen.spec.ts`,
  `e2e/sessions/agent-launch-retained-history.spec.ts`,
  `e2e/launches/agent-launch-story-card-open-session.spec.ts`,
  `dashboard/test-support/runningCursorSessionsPage.ts`, and
  `dashboard/backend-tests/launches/agent-launch-own-record-continuation-race.spec.ts`.

<a id="renovate-remaining-backend-families-after-browser-reporter"></a>

### Prove machine-session reads through typed backend answers

**Identity:** SEED-413#renovate-remaining-backend-families-after-browser-reporter
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/829-prove-machine-session-reads-through-typed-answers/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"7946d5994d6f587cccc4994a439c3398155d1d8916d73d940d19be878bb27c02","plan":"81751012ddce35cfc985dee33074b83603aec6e3764a9a13d52a025ebbe4e1a3"}}
```

- **Goal.** Developers changing the dashboard's machine-session read get fast,
  typed Node Vitest feedback on what an overview or history reader receives.
- **Scope.** The six legacy session-read specs listed in the plan. Exercise
  host reading and record composition, the overview/history split, revision
  reuse and fresh demand, and request admission and encoding. Keep native host
  translation proof with that boundary. Start no server for the Node cases.
  Session mutations, alerts, and other backend families have their own owners.
- **Key examples.** With open records, retained Done records and settled
  attempts, the overview gives the reader the compact listing and the history
  restores the detail under its own revision. A reader holding the current
  revision gets an unchanged answer. A fresh ask can see a changed Codex
  observation while an ordinary ask still reuses a held observation. A full
  answer accepted as gzip decodes to the plain response.

<a id="github-failure-evidence-via-vitest"></a>

### Prove bounded GitHub failure evidence in Node Vitest

**Identity:** SEED-413#github-failure-evidence-via-vitest
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"planned","plan":"../slice-plans/891-prove-bounded-github-failure-evidence-on-vitest/PLAN.md","assessment":"not-ready","reasons":["Awaiting story refinement. The provisional slices are not executable."],"basis":{"document":"af63afa76783449a2605c062b95f08ba1c3e69d1400c4042b1fe210e5dfe5944","plan":"b23fb48cf2c5cc390dbb2edda855bca73760a403354fba3c33c7b63a4d7b77eb"}}
```

- **Goal.** Give Dashboard and CI maintainers fast Node Vitest feedback that
  authenticated GitHub reads leave bounded, safe evidence of failures.
- **Scope.** Cover the diagnostic failure record, its bounds, the oversized
  incident record, evidence after shutdown and restart, and folded stalls.
  These were plan 890's former slices 6–10. Keep real processes, HTTP, and
  durable files where their behavior supplies the observation. The 13-path
  recount and the remaining Chromium retirement for that family belong here.
  Lifetime, shared ownership, and diagnostic admission were delivered by
  [GitHub request lifetime and shared ownership](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest).
- **Key examples.** A failed shared invocation leaves one safe diagnostic
  per observing Dashboard. An oversized answer leaves an incident record
  with its source and cause and no secret. After a restart, the same
  machine retains bounded evidence with the original attribution and
  distinguishes a clean close from a lost process.
- **Replacement trace.** Split at delivered slice 5 from
  SEED-413#github-request-lifetime-and-evidence-via-vitest
  ([plan 890](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/slice-plans/890-prove-github-request-lifetime-and-evidence-on-vitest/PLAN.md)).

**Plan.** [Prove bounded GitHub failure evidence in Node Vitest](../slice-plans/891-prove-bounded-github-failure-evidence-on-vitest/PLAN.md)
This plan is awaiting story refinement and is not ready for execution.
It is not queued.

<a id="remaining-landing-capture-via-vitest"></a>

### Prove the remaining landing capture cases in Node Vitest

**Identity:** SEED-413#remaining-landing-capture-via-vitest
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/895-prove-remaining-landing-capture-on-vitest/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"03df0c1a70f24124cdaf482463d4b52464e3ee54d7af669f08e393c8b4db4bcb","plan":"3a7c2641a7e0f402c570ca07d9ed64a9e80d0d4068f8491f36f870e25474978b"}}
```
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-413#remaining-landing-capture-via-vitest","dependencies":[{"supplier":{"identity":"SEED-413#landing-capture-evidence-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest"},"implementation":"Integrate the delivered landing-capture disposition for the ten owned legacy specs.","rationale":"The two remaining specs are identifiable only after that disposition. Trunk before it still holds the whole family, and the Node owners this story extends land with that story. Shared files alone do not create the wait; starting earlier would reclaim the specs this story must not own.","condition":"The delivered landing-capture story is integrated, and the only legacy backend specs left in this family are one-shot-landing-capture-admission.spec.ts and one-shot-landing-recovery-retention.spec.ts.","state":"satisfied","resolution":{"revision":"079e46bf6b7d47136c435480541b9b8decd2cc29","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest","summary":"The accepted integration publishes the delivered disposition. On that tree the only dashboard/backend-tests/review specs in the one-shot-landing and story-branch-landing family are one-shot-landing-capture-admission.spec.ts and one-shot-landing-recovery-retention.spec.ts. The other ten are deleted or moved to e2e/review.\nCondition satisfied: The delivered landing-capture story is integrated, and the only legacy backend specs left in this family are one-shot-landing-capture-admission.spec.ts and one-shot-landing-recovery-retention.spec.ts.\nAccepted integration: 86dcd4da22cfc8a395189af3b22ee923d89a9f18 on origin/refs/heads/main."}}]}
```

**Goal.** Give Dashboard developers fast Node Vitest proof of the three landing
captures that the delivered landing story left on the legacy runner, so the
family's last two legacy backend specs can be deleted and the
[runner cutover](#retire-legacy-dashboard-backend-runner) loses this
remainder.

**Scope.**

- Own three observations, each on a typed `handleLanding` path with real
  stores, refs and a small bare origin. Compose state with MakeMe and the
  existing `retainedLandingExpiryLaunch.ts` setup:
  - a record that arrives before any prepare;
  - a capture for a deleted launch while its attempt is still kept;
  - replay of the retained pair after real attempt expiry once the workspace
    is gone.
- Keep the existing capture, deletion and retention rules. The change touches
  only tests, unless an observation exposes a defect.
- Before deleting each legacy spec, map every assertion to its current owner.
  The Node specs from the delivered story own the refusal table, record before
  acceptance, expiry, stale writes, replacement, late binding and pin cleanup.
  `e2e/review/one-shot-landing-recovery.spec.ts` owns the installed retry
  after retirement and the single accepted push. An assertion with no owner
  gets one here before its spec is deleted.
- Delete `one-shot-landing-capture-admission.spec.ts` and
  `one-shot-landing-recovery-retention.spec.ts`. Then delete any test-support
  module they alone import.
- The installed reporting retry for the deleted launch relays that refusal.
  It runs in process in Node through the existing installed-reporting
  support.
- **Scope limit.** No new end-to-end journey and no new test-support module.

**Key examples.**

- A launch has a workspace commit but no prepare. A record of that comparison
  is refused with 409. The launch has no landing, its attempt holds no
  preparations, and the refs and checkout are unchanged.
- Two launches each prepare and record their comparisons. The first launch is
  deleted while its attempt is still kept. A capture for it is refused with
  "The reporting session was deleted." The second launch's record, receipt and
  pins are unchanged, and no record is recreated.
- A settled launch's prepared pair was accepted by origin. Its attempt
  expires and the workspace is removed. Replaying the submission returns the
  original receipt with `recorded`, and replaying it again returns the same
  receipt.
- After both legacy specs are deleted, a one-worker backend selection of
  `one-shot-landing`, `story-branch-landing` and `story-branch-retained-landing`
  finds zero cases.

- **Prerequisite.** [Prove retained landing capture in Node Vitest](https://github.com/terryyin/open-dough/blob/079e46bf6b7d47136c435480541b9b8decd2cc29/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest)
  (`SEED-413#landing-capture-evidence-via-vitest`) is integrated. This story
  starts from that disposition, where the other ten specs are gone and the
  Node owners of expiry, deletion, and refusal exist. Trunk before that
  integration still holds the whole family.
- **Original identity.** `SEED-413#landing-capture-evidence-via-vitest`, kept
  so cleanup of that story can still find this remainder.
- **Effort hypothesis.** S, low confidence, assuming the three observations
  fit two proof loops plus the deletion measurement.
- **Safe stopping point.** Both legacy specs are deleted and a one-worker
  backend selection of this family finds zero legacy cases.

**Plan.** [Prove the remaining landing capture cases in Node Vitest](../slice-plans/895-prove-remaining-landing-capture-on-vitest/PLAN.md)

<a id="published-intent-evidence-via-vitest"></a>

### Prove published Intent evidence in Node Vitest

**Identity:** SEED-413#published-intent-evidence-via-vitest
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-413#published-intent-evidence-via-vitest","dependencies":[{"supplier":{"identity":"SEED-434#browse-published-intent-from-local-git","href":"seeds/SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git"},"implementation":"Publish the local Git consumers for pinned Intent candidates, location listings and scoped file reads.","rationale":"The proof migration is defined against the surviving published read boundary. The current GitHub-backed readers and their failure fixtures cannot exercise the selected Git boundary.","condition":"The published Intent readers for candidates, location settings and listing, and scoped file-at use the Review repository at the admitted revision.","state":"waiting"},{"supplier":{"identity":"SEED-435#read-published-ci-inputs-from-local-git","href":"seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git"},"implementation":"Publish the CI status path that consumes verified local branch history.","rationale":"The selected family includes the fresh CI status read and its interaction proof. Its current provider commit-list assertion exercises the path the supplier is replacing.","condition":"CI status consumes verified local Git branch history while CI run and workflow evidence still comes from its configured provider.","state":"waiting"},{"supplier":{"identity":"SEED-324#close-landed-ci-repeat-check-gaps","href":"seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps"},"implementation":"Publish the repeat correction and its final backend proof dispositions.","rationale":"The campaign assigns the repeat proof to plan 607 first. Only accepted delivery identifies its actual residual product-unit cases and avoids converting another story’s cases twice.","condition":"The repeat correction has landed and its accepted proof dispositions make the surviving backend cases and their owners recoverable.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/865-prove-published-intent-evidence-on-vitest/PLAN.md","assessment":"not-ready","reasons":["Slices 1–3 lack an observation of the pinned candidates, locations, and scoped-file consumers in the accepted local Git profile, including its negative results and recovery mapping.","Slice 4 lacks an observation of fresh unread and kept none at the accepted local branch-history boundary, including the provider interaction that replaces the old commit-list trace.","Slice 5 lacks the accepted post-correction runner selection and proof ownership observation needed to confirm or size residual repeat product-unit cases."],"basis":{"document":"3b04b56231f5f3572f25509dae4ff3f15f3c7d283fb2473b0142c10ae2db1ca6","plan":"bfbd5771f3d9bb4ce8fdce60d607995798416b2989348645963e51b842138020"}}
```

**Goal.** Give Dashboard maintainers fast Node Vitest feedback that Intent
shows evidence from the selected published project and revision, and that its
readers distinguish absent evidence from evidence they cannot read.

**Scope.** Account for the six legacy Intent specs in the campaign inventory.
Preserve candidate record and location selection, source-file reachability,
unavailable and recovery outcomes, and CI status admission and fresh and kept
reads. Use the published read boundaries delivered by
[SEED-434](SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)
and [SEED-435](SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git).
After [the repeat correction](SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps)
lands, account for any product-unit proof it leaves on the legacy runner.
The source migrations, repeat behavior and load proof, browser journeys,
and runner cutover have their own owners.

**Key examples.**

- A published pin has candidates and declared source patterns. Reading Intent
  returns that pin’s fixed record and matching paths, and opening a selected
  file returns that pin’s bytes. A neighboring file outside the selection is
  refused before its contents are read.
- Settings may be absent, malformed, or unreadable, and a valid location
  may have no matching files. The locations read distinguishes those answers
  from a failed listing. An absent candidates record and an unreadable one
  likewise remain distinguishable, including recovery when the failure warrants it.
- An unsafe or mixed CI status request is refused before provider work.
  A permitted fresh read with unavailable CI evidence returns a fresh unread
  judgment. With no answer kept for that target, the kept read returns none
  without a provider request.

The safe stopping point is a maintained proof owner or recorded replacement
for each observed case. The six existing paths select 19 cases. The repeat
recount and the supplier boundaries are recorded in the plan.

**Plan.** [Prove published Intent evidence in Node Vitest](../slice-plans/865-prove-published-intent-evidence-on-vitest/PLAN.md)

<a id="prove-launch-attempts-with-typed-state"></a>

### Prove Dashboard launch attempts with typed machine state

**Identity:** SEED-413#prove-launch-attempts-with-typed-state
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/896-prove-launch-attempts-with-typed-state/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"584d95a62580346c5fa89a7e7d5e0d9bc428fd8a00a3183ad44c34fbdae16425","plan":"651c434564bc0411345e226324663fd811939f3e495aaa2a56c17554f304c7ba"}}
```

- **Goal.** Developers changing launch recovery, drain or the duplicate-start
  gate get fast Node Vitest cases that show which machine state drives each
  decision. Today the cases reach that state through the environment.
  `LaunchAttemptOwner` and its admission, continuation, reconciliation and
  verification read the attempt store (`launchAttemptStore.ts`, under
  `HOME` via `machineHome.ts`) and project configuration themselves. So the
  14 launch-owner specs in `dashboard/backend-tests/launches/` (for example
  `agent-launch-confirmed-continuation`, `agent-launch-continuation-interrupted`,
  `agent-launch-change-wait`, `launch-attempt-admission-close`) each repeat a
  stubbed `HOME`, mounted configuration and owner teardown. The duplicate
  gate cases in `agent-launch-duplicate.spec.ts` and
  `agent-launch-codex-duplicate.spec.ts` run the real `execution-start.mjs`
  pipeline although the start is not their subject. Under load they hold only
  because of the 30 s waits and 60 s timeouts added at `02762fffb` (Claude),
  or barely: at load 20 on 2026-11-29 the Codex gate case took 3.0 s
  against its 3 s poll.
- **Scope.**
  - Extend the typed decision and persistence split used for session and
    landing state to launch attempts. The owner's decisions take typed
    attempts and project state. A thin adapter alone reads and writes the
    machine attempt file and configuration.
  - The 14 launch-owner specs compose typed attempts and project state with
    MakeMe for their decisions and keep their existing assertions. They use
    no stubbed `HOME` or mounted configuration and add no test-support
    wrappers.
  - Focused adapter cases keep the real attempt file's behavior: an atomic
    replacement, an unreadable file moved aside, and a refused replacement
    that leaves both stores intact. The real process, Git and native
    observations stay with their current receivers.
  - The duplicate-gate cases in both duplicate specs replace the real start
    pipeline with a held start at the server's `execution-start.mjs` call,
    and wait for that start to arrive. The native fake still counts native
    launches. Remove the 30 s waits and 60 s per-test timeouts added at
    `02762fffb` and keep the default test timeout.
  - Out of scope: the other launch specs that share the start-pipeline load
    signature
    ([sibling](#start-launch-specs-without-the-start-pipeline)), request
    admission ([typed requests](#admit-launch-requests-as-typed-values)),
    and runner removal ([runner cutover](#retire-legacy-dashboard-backend-runner)).
- **Key examples.**
  - A kept attempt with a dead worker and a pending first input is composed
    directly. Continue reruns the same attempt ID and exact request with the
    same effort, and no new attempt is kept.
  - An accepted attempt's outcome write is held. Drain refuses a new Start
    and a Continue, and drain resolves only once that outcome is durably
    recorded.
  - An unreadable kept-attempt state makes Start answer that evidence is
    unreadable, and it starts nothing. Against the real file, one adapter
    case moves the unreadable file aside.
  - A Claude or Codex story start is held at its start call. A second
    identical start, or one with changed choices, answers the duplicate
    `uncertain`/`unconfirmed` result, and the native fake records no second
    launch. Releasing the held start yields one `launched` outcome and one
    launch record.
  - Both duplicate specs pass at a local load average near 20 with the
    default timeout. Measured on the baseline below, the focused selection
    runs no slower.
- **Baseline.** [Worker recovery and drain](https://github.com/terryyin/open-dough/blob/23e911e465339f1b371fd9e36cc99a583c580ac1/.planning/slice-plans/857-prove-launch-worker-recovery-on-vitest/PLAN.md#execution-complete)
  landed at `62522f4f`. Its focused selection ran 23 Node cases in 8.71 s.
  Use the same selection to compare runtime and check for lost observations.
  On 2026-11-29 at load about 20, the two duplicate specs ran 13 cases, all
  passing, with the slowest at 3.0 s (Codex) and 3.5 s (Claude) for the gate
  kept after acceptance.

**Plan.** [Prove Dashboard launch attempts with typed machine state](../slice-plans/896-prove-launch-attempts-with-typed-state/PLAN.md)

<a id="start-launch-specs-without-the-start-pipeline"></a>

### Prove launch outcomes without the real start pipeline under load

**Identity:** SEED-413#start-launch-specs-without-the-start-pipeline
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/897-prove-launch-outcomes-without-the-start-pipeline/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d266dd3c3c451b2c61909f1d61cb498e6759bf4cfcbf3ef72a5702ff2923c5e6","plan":"cbfac1b9b2109e1774d53bb0fae24ef4832f6751461d668355b00ba522bf8c45"}}
```

- **Goal.** Developers running the Dashboard backend suite on a loaded
  machine get the same result as CI from the eleven launch specs below. Today
  each case runs the real start pipeline inside the 5 s default test timeout:
  `execution-start.mjs draft` and `start`, two Node processes and about 50 Git
  processes per launch, including three `git fetch origin` calls and two
  throwaway worktree add/remove pairs. Most of these cases test the dashboard's
  reaction to a start answer, not the start itself.
- **Scope.**
  - Applies to `agent-launch-{,codex-}model-boundary`,
    `agent-launch-follow-up-file-admission`,
    `agent-launch-incomplete-reporting-settlement`,
    `agent-launch-codex-lifetime`, `admitted-session-start`,
    `ad-hoc-existing-changes-start`, `execution-checkout-start-stops`,
    `isolated-start-{after,before}-establishment` and
    `agent-launch-preparation-continuation-refusal` in
    `dashboard/backend-tests/launches/`.
  - Cases that observe the dashboard's handling of a start answer get that
    answer from a start stand-in at the server's installed start command
    call (`execution-start.mjs draft` and `start`). The answer can be
    instant, held, stopped before or after establishment, timed out, or
    unreadable. The dashboard's own start handling still runs: kept starts,
    the origin gate, the timeout warning, refusal wording and recovery.
    [Typed machine state](#prove-launch-attempts-with-typed-state) plans a
    stand-in one level higher, for the whole start. This story does not wait
    for it. Cases keep their assertions about the dashboard. An assertion
    about the start's own effect, such as a moved origin or a worktree the
    start made, may become an assertion on the stand-in's answer only where
    `Distribution/tests` already prove that effect. The native fake still
    counts native launches.
  - A case keeps the real start only when it observes the start's own effect
    on Git or the workspace, for example a worktree or branch that the start
    made and Continue reuses. Each such observation keeps one case. If those
    cases still miss the default timeout at the evaluation load, make the
    installed start cheaper by cutting redundant fetches and throwaway
    worktrees. Its own `Distribution/tests` must still pass, and the
    behavior they cover stays the same.
  - Keep the default test timeout and add no waits or per-test timeouts.
    Where the start is the hold point, replace 3 s polls with waits on the
    stand-in's arrival. Add no test-support wrappers. The
    wrappers that rewrite the installed start (`recordStarts`, `holdStarts`)
    only lose callers.
  - Out of scope: the two duplicate specs (kept by
    [typed machine state](#prove-launch-attempts-with-typed-state)), request
    admission ([typed requests](#admit-launch-requests-as-typed-values)),
    runner removal ([runner cutover](#retire-legacy-dashboard-backend-runner)),
    and launch specs not listed above.
- **Key examples.**
  - The story's chosen model is sent and its alias kept
    (`agent-launch-model-boundary`). The start answers instantly from the
    stand-in, no `execution-start.mjs` process runs, and the native fake
    receives the chosen model.
  - A Start is held at admission (`admitted-session-start`). The stand-in
    holds the start, nothing is dispatched while it is held, and once it is
    released the session opens on the published Taken story.
  - An execution checkout start times out
    (`execution-checkout-start-stops`, the case that failed in the baseline
    below). The stand-in holds the start past its timeout. The published
    claim is kept, and Continue continues in that checkout with landing
    authority and no second start.
  - A start stops before any workspace existed
    (`isolated-start-before-establishment`). The stand-in answers the stop,
    nothing is kept, and a later Start chooses its workspace afresh.
  - A start stopped after it made its worktree is resumed by Continue in the
    kept workspace and branch. If the observation is the worktree that the
    start made, the case keeps the real start, and it must pass under load
    with the default timeout.
  - An installed start that prints nothing readable launches nothing and
    publishes nothing (`execution-checkout-start-stops`). The case reads the
    installed script's output, so it keeps the real call to its replaced,
    instant script.
- **Evaluation.** All eleven specs pass at a local load average near 20 with
  the default timeout. On the baseline below, the focused selection runs no
  slower and loses no observation.
- **Baseline (2026-11-29, `fc8c8a493`, load ≈39).** The eleven specs ran
  44 cases in 66.3 s, and 43 passed. `execution-checkout-start-stops` "a
  timed-out execution checkout start keeps its published claim…" failed its
  3 s `vi.waitFor` (still `uncertain`/`unconfirmed`). Thirteen cases took
  3.0–4.8 s against the 5 s timeout. The slowest was
  `isolated-start-before-establishment:109` at 4.76 s. The command form was
  `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- <the eleven specs>`.
- **Cause (plan 853 diagnosis, 2026-11-27).** At load 15 one launch took
  2.2–3.1 s, and 19 of 22 local failures hit the test timeout rather than the
  3 s poll. The failures occurred equally on base and branch.
- **Provenance.** Split from
  [typed machine state](#prove-launch-attempts-with-typed-state) on
  2026-11-29 at Terry's choice. That story keeps the two duplicate specs.

**Plan.** [Prove launch outcomes without the real start pipeline under load](../slice-plans/897-prove-launch-outcomes-without-the-start-pipeline/PLAN.md)

<a id="admit-launch-requests-as-typed-values"></a>

### Admit Dashboard launch requests as typed values

**Identity:** SEED-413#admit-launch-requests-as-typed-values
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/898-admit-launch-requests-as-typed-values/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"604c9727cfb035c2672a5063423efdfc3f2cc8b3b9ff1b6e1b5f76c75735e100","plan":"1946de4b654bc7ec57bdc00eaf1b2160691bd503b6cf57bdbcea6f0969945f65"}}
```

- **Goal.** Developers proving a Dashboard launch admission decision in
  Node Vitest pass a typed launch request and see that decision. Today the
  decision sits in `launchRequest`
  (`dashboard/server/agentLaunchAdmission.ts`), which reads the HTTP body,
  and the accept branch of `answer()`
  (`dashboard/server/launchBoundaryAnswer.ts`) is only reached through that
  request. Specs that need the decision therefore build a `Socket`,
  `IncomingMessage` and `ServerResponse`. Parsing alone is already typed
  (`admittedLaunchRequest`). The repeated construction is the rest of
  accept: a known project, the host, settings, selected options and the
  session policy. The specs that still build the message for that decision
  are `launches/agent-launch-refusal.spec.ts`,
  `launches/agent-launch-model-admission.spec.ts`,
  `launches/agent-launch-codex-options.spec.ts` and
  `sessions/agent-launch-session-refusal.spec.ts`.
- **Scope.**
  - The accept decision takes a typed launch request. It keeps today's
    refusals and the admitted request: a malformed shape, an unknown
    project, a host that cannot run the workflow, settings the host does
    not offer, selected options the installation does not have, and a
    session policy the installation cannot establish. A thin HTTP adapter
    keeps origin checking, the method, the content type and JSON parsing,
    then calls that decision. The accept branch still dispatches only an
    admitted request, and still reads the host header and the
    terminal-handoff header.
  - These specs call the typed entry for that decision and keep the
    refusal wording, the absence of dispatch, and any checkout or native
    observation they already make. They build no socket for the decision
    and add no test-support wrapper:
    `launches/agent-launch-model-admission.spec.ts`,
    `launches/agent-launch-codex-options.spec.ts`,
    `sessions/agent-launch-session-refusal.spec.ts`, and the request-shape
    and unknown-project Starts in `launches/agent-launch-refusal.spec.ts`.
  - Cases whose observation is the HTTP status, a header, or the origin
    stay on the adapter and keep their current assertions. In the refusal
    spec that is a Start from another origin, with no Origin, with a
    cross-site mark, or with a foreign Host; a non-JSON body; and a method
    other than POST.
  - Landing admission already takes typed values (`admitLandingRequest`).
    This story does not redo it. The `submitLanding` cases that refuse
    before reading a non-JSON body stay on the request stream.
  - Out of scope: host-options catalog reads
    (`agent-launch-codex-catalog`), session reads, attempt change reads,
    Continue and the other non-accept routes, review, completion and
    terminal sockets. The start-pipeline specs, including
    `agent-launch-codex-lifetime`, stay with
    [their story](#start-launch-specs-without-the-start-pipeline). Typed
    attempt state stays with
    [its story](#prove-launch-attempts-with-typed-state). Runner removal
    stays with [runner cutover](#retire-legacy-dashboard-backend-runner).
    This story does not remove a `HOME` stub or mounted configuration
    where the decision still reads the installation or the host's options.
- **Key examples.**
  - A Claude story request with effort `extreme` is submitted as a typed
    launch request. Admission refuses it before any Claude process starts,
    and the message names the allowed efforts. No socket is built.
  - An execution request that asks for one-shot automatic landing is
    submitted as a typed request after the installed session-policy script
    is removed. Admission refuses it before dispatch, nothing is kept, and
    the checkout is unchanged.
  - A Start with an empty identity, and a Start for an unknown project,
    are refused from a typed request before dispatch.
  - A Start whose Origin is another site is refused by the adapter with
    status 403 before the accept decision runs. A Start whose body is not
    JSON is refused before that decision runs.
  - A Codex refinement that selects `--explore` when that option is not
    installed is refused from a typed request before native creation. The
    same request with no extra option is admitted.
- **Provenance.** Named by the post-change refactor pass of
  [session retention, one-shot starts and input](https://github.com/terryyin/open-dough/blob/162a60bd6b5378db843deadc972fbac8728c6352/.planning/slice-plans/874-prove-session-retention-and-input-on-vitest/PLAN.md#3-refuse-a-session-policy-that-cannot-be-established).

**Plan.** [Admit Dashboard launch requests as typed values](../slice-plans/898-admit-launch-requests-as-typed-values/PLAN.md)

<a id="retire-legacy-dashboard-backend-runner"></a>

### Run the entire Dashboard backend unit suite on Node Vitest

**Identity:** SEED-413#retire-legacy-dashboard-backend-runner
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-413#retire-legacy-dashboard-backend-runner","dependencies":[{"supplier":{"identity":"SEED-413#finish-backend-vitest-renovation-after-launch-attachments","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#finish-backend-vitest-renovation-after-launch-attachments"},"implementation":"Land the typed Story Notes and note-follow-up checks with native confirmation preserved in E2E.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No Story Notes or note-bearing follow-up unit case depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"dec37b6b829b7b5d20a57df4a3775e9c6a015faa","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#finish-backend-vitest-renovation-after-launch-attachments","summary":"The exact five-spec backend selection passed all 41 cases in Node Vitest, covering 29 pilot cases, 11 previously mounted launch cases, and one valid Attach contrast. The twelfth original launch case passed in Chromium E2E in e2e/stories/recently-done-cursor-follow-up-notes.spec.ts with the same kept input confirmed and its admitted note version sent. The Dashboard sent-state journey passed separately. The archived plan records the selectors and timing checks. No Story Notes or note-bearing follow-up unit case depends on the legacy backend runner.\nCondition satisfied: No Story Notes or note-bearing follow-up unit case depends on the legacy backend runner.\nAccepted integration: 720879458315e6b86aa70f5d9a609274de119f31 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-launch-starts-and-recovery-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-starts-and-recovery-on-vitest"},"implementation":"Integrate the proof disposition for the eight launch admission and settlement paths in slices 1–4.","rationale":"Runner cutover removes the legacy execution path. Its eight proof paths must have maintained owners before that removal. A separate supplier owns legacy recovery, worker, change and drain proofs.","condition":"No launch admission or settlement case in the original story's delivered slices 1–4 depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"420905723de59e71180451879726f684dcc7915e","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-starts-and-recovery-on-vitest","summary":"The retained launch admission and settlement plan accounts for all eight legacy spec paths. The replaced fixture-only spec was removed with its fixture. The seven surviving paths and maintained cross-server, admission-close and worker controls passed in the one-worker Node Vitest selection, with zero Chromium selections. The integrated 61-case check also passed both worktree-retry cases and Dashboard typecheck. The plan preserves the receiving real process, Git and native E2E observations. The six worker recovery and drain paths remain assigned to the queued follow-up.\nCondition satisfied: No launch admission or settlement case in the original story's delivered slices 1–4 depends on the legacy backend runner.\nAccepted integration: 6eaca3b874431ad8c5e1dca386b6a4dc6b49e5ac on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-launch-worker-recovery-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-worker-recovery-on-vitest"},"implementation":"Integrate the proof disposition for the six worker recovery, continuation, change, reconciliation and drain legacy specs.","rationale":"Runner cutover removes the legacy execution path. The cases transferred from the original story still need their Node or retained E2E proof before the runner can be removed.","condition":"No legacy launch worker recovery, continuation, change, reconciliation or drain case in the six-spec follow-up still depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"23e911e465339f1b371fd9e36cc99a583c580ac1","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-worker-recovery-on-vitest","summary":"All six paths now run on Node Vitest in place: agent-launch-continuation-interrupted, agent-launch-uncertain-continuation, agent-launch-worker-handoff, agent-launch-change-wait, settled-attempt-reconciliation and dashboard-update-drain. Own-record settlement moved to the new Node spec agent-launch-confirmed-continuation. The final one-worker backend selection at 7af0fb4a6 ran 23 Node cases with no Chromium case, all passing first try. Native receipt, server death, the phone effort check and preview replacement stay in their E2E journeys, which passed 11, 1 and 10 cases. Plan 857 completed all seven slices; its Delivered notes record each slice's proof and mutation checks.\nCondition satisfied: No legacy launch worker recovery, continuation, change, reconciliation or drain case in the six-spec follow-up still depends on the legacy backend runner.\nAccepted integration: 62522f4fa327ea55218cd963a3bef90c9c50eb8a on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-native-session-and-terminal-lifecycle-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-and-terminal-lifecycle-on-vitest"},"implementation":"Land the proof disposition for Mark as done, native stop and removal, record deletion and reopening.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No Done, stop, delete or reopen unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"499d3b82bfe3b987b927c3f77aaece6d0f68fd2d","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-and-terminal-lifecycle-on-vitest","summary":"The integration candidate passed 56 Node Vitest cases across all 14 mapped specs, with zero backend Chromium selections and zero retries. Archived plan 867 accounts for all 58 legacy cases, including the shared origin duplicates. The retained E2E selection passed, including terminal reopen and record deletion. The accepted integration has the same runtime and proof source bytes as the tested candidate.\nCondition satisfied: No Done, stop, delete or reopen unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 03e815bda8318b75c4c627022a7ed3e114f50419 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-published-dashboard-reads-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-published-dashboard-reads-on-vitest"},"implementation":"Land the maintained proof disposition for published Follow up evidence.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for published Follow up evidence is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"c57304660d75709c648e3129d8cf175f393b1a93","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-published-dashboard-reads-on-vitest","summary":"All six published Follow up specs now run on Node Vitest in place, plus agent-launch-follow-up-forged-context and agent-launch-follow-up-line-resume split from them. The final one-worker selection of those eight specs ran 17 Node cases and no Playwright case in 23.1 s, against 18 Playwright cases in 68.0 s at the base. Each refusal was checked by disabling its production guard. The two Intent browser journeys in e2e/intent/intent-story-follow-up.spec.ts keep the actual selection and first-input receipt and passed. The merged state at the integration passed 61 Node cases across the follow-up and continuation specs. Plan 859 at the recoverable revision maps every legacy case.\nCondition satisfied: The proof disposition for published Follow up evidence is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: cce90482c879d459a7dd3da56939c0e34e9cb8b8 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-dashboard-configuration-and-serving-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-dashboard-configuration-and-serving-on-vitest"},"implementation":"Land the settings and product runtime proof disposition.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No configuration or serving unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"13d7e049249851833514e2eb598eacb022d34fba","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-dashboard-configuration-and-serving-on-vitest","summary":"All 13 configuration specs and the nine product-facing runtime specs (boundary-server, dev-server-cache-ownership, production-deployment, production-qualification, production-update-selection, production-watcher-preview, production-watcher-refusals, serving-modes; production-watcher-setup-lifetime moved to e2e/runtime) import vitest and run on Node Vitest. Plan 868's integrated gate ran 68 Node cases and 0 Chromium cases, and branch CI passed on the merged state (run 45936529444).\nCondition satisfied: No configuration or serving unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 132c431b3b494ca3c3e86d1e0cc0ab51f0a7484c on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#finish-backend-vitest-renovation-after-launch-options","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#finish-backend-vitest-renovation-after-launch-options"},"implementation":"Land the typed upload and claim cleanup checks, with accepted delivery kept in E2E.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No launch attachment unit case depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"ee8d963f593e06a2a2ca518b8c4072e888b8bae6","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#finish-backend-vitest-renovation-after-launch-options","summary":"The integrated backend selector classifies both selected launch attachment specs as Node Vitest. Six focused Node cases passed, covering the former upload, cleanup, filename and selection observations. The retained Chromium refinement and recovery journeys passed and verify accepted bytes at the ordered native paths and the reused recovery path. The archived slice plan records the commands and proof.\nCondition satisfied: No launch attachment unit case depends on the legacy backend runner.\nAccepted integration: fec5480484657266e715615024f3d6b630ad4b35 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-324#close-landed-ci-repeat-check-gaps","href":"seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps"},"implementation":"Land the retained repeat and load proof disposition for the correction.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"All repeat correction proof and load obligations have maintained owners through cutover.","state":"waiting"},{"supplier":{"identity":"SEED-413#prove-installed-story-starts-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-installed-story-starts-on-vitest"},"implementation":"Land the proof disposition for installed execution and refinement starts.","rationale":"Runner cutover removes the legacy execution path. This supplier owns the disposition of these product observations before that removal.","condition":"No installed execution or refinement start case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"79475eaef07720be5bdd25722433060d62f8a19a","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-installed-story-starts-on-vitest","summary":"The integrated backend selector classifies all 18 selected specs as Node Vitest and selects zero of them for Playwright. The archived plan and proof record map the 15 legacy specs to 48 passing typed real-Git cases, with eight passing retained Chromium E2E cases for actual native dispatch, kept starts and restart. The runner cutover owns its existing harness and survivor recount.\nCondition satisfied: No installed execution or refinement start case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 5725b315656e159e4cfc59dc069b9edf76b3091d on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-session-workspace-starts-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-workspace-starts-on-vitest"},"implementation":"Land the proof disposition for workspace choice, admission and scheduled launch.","rationale":"Runner cutover removes the legacy execution path. This supplier owns the disposition of these product observations before that removal.","condition":"No workspace choice or scheduled launch case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"daea1238c354addf980ff601d7b794fe4523c927","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-workspace-starts-on-vitest","summary":"Plan 848 moved 18 of the 19 mapped workspace and scheduled launch specs. Plan 854 at cfd4dcfac7e06fa70e73be54cca2ad6626b1ab36 moved its remaining isolated Codex case to Node Vitest and removed the legacy spec. The same case observes the established worktree cwd, codex branch namespace and ordered native input. The mapped backend listing on integrated d4c2df6a0d40041869a89b395f8fd28316a46db1 found 46 Node cases and zero legacy cases. The separately owned scheduled admission case stays outside this supplier’s scope.\nCondition satisfied: No workspace choice or scheduled launch case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: d4c2df6a0d40041869a89b395f8fd28316a46db1 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-native-first-input-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-first-input-on-vitest"},"implementation":"Land the proof disposition for host choices and first native input.","rationale":"Runner cutover removes the legacy execution path. This supplier owns the disposition of these product observations before that removal.","condition":"No host-choice or first-input case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"eac4d5e9e4041f64f603a5afc08378552a9c433c","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-first-input-on-vitest","summary":"The integrated maintained backend selection passed 88 Node Vitest cases across 21 specs, with zero Playwright cases and zero retries. Plan 849 at the recoverable revision maps all 79 legacy observations and separates four unchanged creation controls from 84 migrated Node cases. The retained Chromium selection covers 24 cases, including the moved real worker shutdown and restart. No host-choice or first-input case in this supplier’s scope depends on the legacy backend runner.\nCondition satisfied: No host-choice or first-input case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: cbab58ebbe335734f8990002e6fb50fec0df4738 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-follow-up-context-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-follow-up-context-on-vitest"},"implementation":"Land the proof disposition for ordinary follow-up context and retry.","rationale":"Runner cutover removes the legacy execution path. This supplier owns the disposition of these product observations before that removal.","condition":"No ordinary follow-up context case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"76b599da18dca0da2499f87944e2c6020f4f0807","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-follow-up-context-on-vitest","summary":"The ordinary follow-up Playwright specs (boundary, story, identity, live, codex, cursor) and the membership spec are deleted. Their observations run as Node Vitest: session input, established input, story input, attempt identity, refusal, continuation, and the cross-server repeat. None of those cases select the legacy backend runner. The intent check caught a continuation that dropped the recorded source context.\nCondition satisfied: No ordinary follow-up context case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 2cd10b04b890e30d764289c4b21eefbf877cd8ca on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-kept-launch-records-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-kept-launch-records-on-vitest"},"implementation":"Land the proof disposition for retained launch record behavior.","rationale":"Runner cutover removes the legacy execution path. This supplier owns the disposition of these product observations before that removal.","condition":"No retained launch record case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"29e3287e862e5d5415d32653b3e71c91287b90a8","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-kept-launch-records-on-vitest","summary":"The plan's maintained backend selection over the seven retained launch record specs, with the new Vitest owners, selected 26 Node Vitest cases and zero Playwright cases. All passed on one worker in 6.5 s, against 18 legacy Chromium cases and 50.7 s at the base. start-store, launch-observations and agent-launch-host-identity were converted in place. launch-records-across-processes and launch-record-store replace the three records specs. The refused kept start joined agent-launch-boundary. Plan 851 at the recoverable revision maps every legacy case. agent-launch-records-shared-machine.spec.ts is deleted. Its remaining catalog fixture observations (one bare catalog origin, the same installed checkout for both servers, Claude cwd in that checkout) test test-support/support/catalogProjectOrigin.ts, not product records, and now fall under this consumer's harness and fixture boundary; recover them from 48e1d1f37.\nCondition satisfied: No retained launch record case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 1600a87c37e1073a306f8273709c21e06df10f97 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#published-read-admission-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#published-read-admission-via-vitest"},"implementation":"Land the maintained proof disposition for published read admission.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for published read admission is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"ebdf4ebac57a7d7cd41172def1b8089a2d4fd455","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-read-admission-via-vitest","summary":"Plan 860 accounts for all twelve legacy observation spec paths. Its maintained one-worker selection passed 103 published-read family cases and six existing cold Git cases in Node, with zero legacy Chromium cases and no retries. The combined branch selection also passed at c8dfc7ba4, and integration preserved the executable tree of the CI-passing closure tip. The Node HTTP witness retains wire admission, response, and CLI child departure, and the maintained Board, Review, follow-up, and roster E2E owners retain the visible journeys. The published proof meets this supplier condition for the backend runner cutover.\nCondition satisfied: The proof disposition for published read admission is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: dc1c2cb1b12bce3e98bc0031ac201e790bc7c7f8 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#published-refresh-lifecycle-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#published-refresh-lifecycle-via-vitest"},"implementation":"Land the maintained proof disposition for published refresh lifecycle.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for published refresh lifecycle is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"waiting","resolution":{"revision":"1c16742096a870ab1cb988b9757c1b3b64c3fad9","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-refresh-lifecycle-via-vitest","summary":"The disposition is published. Retained answers and cross-revision reuse run in Node Vitest, and the shared-listing specs were removed with trunk. Three surviving product-unit specs still import pageTest and run on the legacy backend runner: dashboard/backend-tests/observation/authenticated-read-revision-check.spec.ts, authenticated-read-revision-stream.spec.ts, and authenticated-read-revision-stream-setup-departure.spec.ts. The developer kept the stream specs because trunk still has them, and kept trunk's revision-check spec after trunk removed revisionChecks.ts. Next action: leave this dependency waiting and recount those three specs before removing the legacy backend runner.\nCondition remains unresolved: The proof disposition for published refresh lifecycle is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: c59e44bb019072cb90392dff78f8efb2a422db64 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#authenticated-github-observation-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#authenticated-github-observation-via-vitest"},"implementation":"Land the maintained proof disposition for authenticated GitHub observation's failure classification, held and resumed reads, and shared requests and turn timing.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for authenticated GitHub observation's failure classification, held and resumed reads, and shared requests and turn timing is published, and those surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"71cc76188db2356fd0f4cd2f064cfd27be95c037","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#authenticated-github-observation-via-vitest","summary":"Plan 862 retired ten legacy observation specs (transient-eligibility, directed-wait, output-bound, backoff, cooldown, cooldown-reach, wait-in-turn, resumption, shared, turns-timing) and the five sharing, refusal and admission cases of authenticated-read-shared-failures and authenticated-read-turns. Their observations run in 49 plain Node Vitest cases with zero Chromium cases: `(observation/authenticated-read-(failure-report|output-bound|admission|resumption|request-turns|shared-requests|server-timing)|configuration/project-add-while-held)\\.spec\\.ts$` passed 49/49 at b0db97567 and again on the merged state 6cd3227d5, with green branch CI. The developer chose to split the story after slice 3; request lifetime, the two-Dashboard and CI owner, diagnostics, incident evidence and stalls (13 paths, including the three remaining Chromium cases of shared-failures and turns) moved to SEED-413#github-request-lifetime-and-evidence-via-vitest, which this consumer now waits on separately. The removed obligation therefore follows that explicit split decision.\nCondition satisfied: The proof disposition for authenticated GitHub observation's failure classification, held and resumed reads, and shared requests and turn timing is published, and those surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: 509fe32fe4da7527d96da52e3227ab5562028445 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#published-review-comparisons-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#published-review-comparisons-via-vitest"},"implementation":"Land the maintained proof disposition for published Review comparisons.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for published Review comparisons is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"cc7802ace20bd4475751c5e75713d983290607e5","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-review-comparisons-via-vitest","summary":"Plan 863 replaced all 19 legacy published-Review specs (55 Chromium cases) with Node Vitest owners, landed on main at 99e94dcb8. At that revision the only dashboard/backend-tests/review specs not importing vitest are the 12 landing-capture specs owned by plan 864. The family selection passed 137 of 137 Node cases at one worker (plan 863 Proof and local gate).\nCondition satisfied: The proof disposition for published Review comparisons is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: 99e94dcb8701836c7af234b766616340efcb109a on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#landing-capture-evidence-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest"},"implementation":"Land the maintained proof disposition for the ten legacy landing specs the delivered slices own.","rationale":"Runner cutover removes the legacy execution path. The supplier owns the ten specs selected for its delivered outcome before that removal. The developer split the other two specs to SEED-413#remaining-landing-capture-via-vitest, which this consumer waits on separately.","condition":"The proof disposition for the ten legacy landing specs owned by the delivered slices is published, and those surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"079e46bf6b7d47136c435480541b9b8decd2cc29","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest","summary":"The ten legacy specs owned by the delivered slices are gone from dashboard/backend-tests. The binding and deletion specs are deleted, and the installed journeys now live in e2e/review. Their surviving product-unit cases are the Node specs those slices added, so they no longer require the legacy backend runner. The two remaining legacy specs stay with SEED-413#remaining-landing-capture-via-vitest.\nCondition satisfied: The proof disposition for the ten legacy landing specs owned by the delivered slices is published, and those surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: 86dcd4da22cfc8a395189af3b22ee923d89a9f18 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#published-intent-evidence-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#published-intent-evidence-via-vitest"},"implementation":"Land the maintained proof disposition for published Intent evidence.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for published Intent evidence is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"waiting"},{"supplier":{"identity":"SEED-413#machine-observation-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#machine-observation-via-vitest"},"implementation":"Land the maintained proof disposition for Dashboard machine observations.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal.","condition":"The proof disposition for Dashboard machine observations is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"satisfied","resolution":{"revision":"acf16a47afc535fd6ddc787ee13c116b723a8e72","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#machine-observation-via-vitest","summary":"Plan 866 Final comparison records the maintained proof for every one of the seven legacy cases from git-files-identity.spec.ts and host-status.spec.ts. The replacements ran 16 Node Vitest cases and zero Chromium cases. The original host status spec was removed. The three replacement specs passed again with Vitest 5.1.2, and branch CI passed on both the combined branch and its closure. The accepted integration contains the completed proof and retained Sessions Sidebar E2E journey.\nCondition satisfied: The proof disposition for Dashboard machine observations is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: 17471d5d744f23b6b036ea60d02f2a614a32c6ba on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-session-completion-reporting-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-completion-reporting-on-vitest"},"implementation":"Land the proof disposition for session completion reporting and final report admission.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No completion reporting unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"1308a09321731e3b91077cd93968609cecf3c803","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-completion-reporting-on-vitest","summary":"All 11 legacy completion specs left backend Playwright: nine run on Node Vitest in place (agent-completion-{attempt-loss,binding,early-recovery,identity,input,returned-closure}, admitted-session-{no-change,shared-checkout}-completion, final-report-admission), agent-completion-{quiet-closure,superseded} were deleted with their observations moved to the new Node specs agent-completion-{refusals,quiet-recovery,later-reports}. The final selection ran 28 Node cases and zero Playwright cases (plan 870 Final comparison at the before-cleanup revision); integrated at 1fdf5b1d3 with branch CI green on e2e23ba69.\nCondition satisfied: No completion reporting unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 1fdf5b1d3b76a27450e68290f7946bc9e0e42753 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-native-session-observation-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-observation-on-vitest"},"implementation":"Land the proof disposition for native session observation, alerts and the Sessions replay.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No session observation or alert unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"0e82130ff6693e0f9a7b936aa8871aacb6ebbfee","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-observation-on-vitest","summary":"The maintained selection on accepted integration e49a4aa8 covered the nine legacy session observation, alert and replay specs. It selected 19 Node Vitest cases and zero Playwright cases. All 18 active cases passed and the opt-in replay was skipped. Plan 869 maps the 19 active predecessor cases and opt-in measurement, with the redundant Cursor sharing case consolidated. The enabled replay and all 14 retained Chromium cases passed locally before integration. The resulting unit proof no longer requires the legacy backend runner.\nCondition satisfied: No session observation or alert unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: e49a4aa8d64245bc2560cd5b044d6f5cded010e9 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-terminal-attach-and-cursor-turns-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-terminal-attach-and-cursor-turns-on-vitest"},"implementation":"Land the proof disposition for terminal attach.","rationale":"Runner cutover removes the legacy execution path. Disposition of these terminal attach checks belongs to their existing supplier before that removal.","condition":"No terminal attach unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"0f91c70c84ffdbcd0d79126cdb741b4c2879f236","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-terminal-attach-and-cursor-turns-on-vitest","summary":"All five legacy terminal attach specs now run on Node Vitest in place or split by question: agent-terminal-admission (11, new) and agent-terminal-boundary (6), agent-terminal-resize (2), agent-terminal-close (1), agent-terminal-codex-close (1) and agent-terminal-codex (3). The one-worker selection of those six files ran 24 Node cases and zero Playwright cases, all passing, at 12.5 s; the integrated merge reran them with the trunk Done/stop specs, 40 cases passing. Plan 871 at the before-cleanup revision records each slice's proof, and an Intent Coverage break on the Codex resume environment was caught.\nCondition satisfied: No terminal attach unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 66d05a5eae9d44f78fde7b4c935ef467b2a5cd6a on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-cursor-runner-lifecycle-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-runner-lifecycle-on-vitest"},"implementation":"Land the proof disposition for the Cursor runner lifecycle.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No Cursor runner unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"4e89cf93f9664722e1ba16ef786cc6472c45c3d1","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-runner-lifecycle-on-vitest","summary":"All 25 observations of the seven legacy Cursor runner specs now run in Node Vitest: six session specs converted in place and the terminal runner spec split into cursor-runner-{start-admission,process-ownership,rejoin,dashboard-close,stop} with sessions/cursor-runner-current-proof. The legacy terminal file and its runner support modules are deleted. The final focused gate selected 28 Vitest cases and zero Playwright cases, all passing; branch CI passed on the merged state acd7addf0 and Intent Coverage caught a removed replacement-under-lock fault.\nCondition satisfied: No Cursor runner unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: a5ccc1c59cd64f1a16b46046836961c08bb38e9e on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-session-retention-and-input-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-retention-and-input-on-vitest"},"implementation":"Land the proof disposition for session retention, one-shot session starts and session input.","rationale":"Runner cutover removes the legacy execution path. Disposition of these product checks belongs to their existing supplier before that removal.","condition":"No retention, one-shot session start or session input unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"6656107c8ab9b33e998f6393e5df4491bc74449d","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-session-retention-and-input-on-vitest","summary":"All nine supplier spec paths now run on Node Vitest. The plan's local gate on the final slice candidate selected 27 Node cases and 0 Chromium cases with zero retries (34.972 s summed, 51.47 s elapsed at load 18–26); the same selection at the starting revision selected 27 Chromium cases. Plan 874 at this revision records the per-slice dispositions. No retention, one-shot session start or session input unit case in this supplier's scope depends on the legacy backend runner.\nCondition satisfied: No retention, one-shot session start or session input unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: e2774c6481e8a3e7787b85babb99845a68b9e093 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#prove-cursor-turns-on-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-turns-on-vitest"},"implementation":"Land the proof disposition for Cursor turns.","rationale":"Runner cutover removes the legacy execution path. Disposition of these Cursor turn checks belongs to their supplier before that removal.","condition":"No Cursor turn unit case in this supplier’s scope depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"aa6ee4483c067e5ab32541ab8e76a7e4e9968c1f","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-turns-on-vitest","summary":"All six Cursor turn specs (18 cases: agent-terminal-cursor{,-exit,-idle,-launch,-launch-wait,-trust-join}.spec.ts) now run on Node Vitest (18/18 passed, 74.04s summed case time, 77.32s elapsed; 0 Playwright tests listed), workingKeptCursorTest and the pageTest import were removed from keptCursorTurn.ts, npm run typecheck:dashboard passed, and Dough Intent Coverage returned Caught on the trust-prompt readiness gate.\nCondition satisfied: No Cursor turn unit case in this supplier’s scope depends on the legacy backend runner.\nAccepted integration: 54c3899ad57382bf893f524a28de04966f070aff on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#fast-runtime-unit-cases","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#fast-runtime-unit-cases"},"implementation":"Move every dashboard/backend-tests/runtime/ case to fast Node Vitest unit cases or a named end-to-end owner.","rationale":"Runner cutover removes the backend Playwright path. 27 runtime specs still run on it, and their disposition now belongs to the runtime story.","condition":"No dashboard/backend-tests/runtime/ case depends on the legacy backend runner.","state":"satisfied","resolution":{"revision":"7fdf8e265edfb72ded348f3845080a186f5a39f1","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#fast-runtime-unit-cases","summary":"The whole dashboard/backend-tests/runtime/ folder ran 102 cases, all in the Node Vitest project, 812 ms summed, slowest 83 ms (plan 879 slice 8 proof record at load 26); after integration the merged tree ran 104 runtime and launch-wait cases with no Playwright project. No spec in the folder imports Playwright fixtures; real process, Git, npm and build behavior moved to named E2E cases (production-qualification-git, dev-server-cache-ownership, published-development-install) and runner scripts (fake-gh-real-owner.sh, production-build-gate.sh).\nCondition satisfied: No dashboard/backend-tests/runtime/ case depends on the legacy backend runner.\nCondition satisfied: No dashboard/backend-tests/runtime/ case depends on the legacy backend runner.\nAccepted integration: 125d39333c453b32348f2cbce6f696d529b46e92 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#github-request-lifetime-and-evidence-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest"},"implementation":"Land the maintained proof disposition for GitHub request lifetime and failure evidence.","rationale":"Runner cutover removes the legacy execution path. The supplier owns every product case selected for its outcome before that removal; it took over these cases from SEED-413#authenticated-github-observation-via-vitest at its split.","condition":"The proof disposition for GitHub request lifetime and failure evidence is published, and its surviving product-unit cases no longer require the legacy backend runner.","state":"waiting","resolution":{"revision":"489d36d1a027b1203366ac5eca2574a6e13bbdf9","path":".planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest","summary":"Lifetime, shared ownership, and diagnostic admission are published on Node Vitest. Failure evidence is not. It remains SEED-413#github-failure-evidence-via-vitest, not ready and not queued. These product-unit specs still import pageTest and run on the legacy backend runner: authenticated-read-diagnostics.spec.ts, authenticated-read-diagnostics-bounds.spec.ts, authenticated-read-incident-record.spec.ts, authenticated-read-incident-record-bounds.spec.ts, authenticated-read-incident-record-restart.spec.ts, authenticated-read-incident-record-lifecycle.spec.ts, and authenticated-read-incident-record-stalls.spec.ts. Next action: leave this dependency waiting until that story publishes its disposition.\nCondition remains unresolved: The proof disposition for GitHub request lifetime and failure evidence is published, and its surviving product-unit cases no longer require the legacy backend runner.\nAccepted integration: 8885e2fb2bf8d81929b22eb6b0dcd55cc437bb57 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-413#remaining-landing-capture-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#remaining-landing-capture-via-vitest"},"implementation":"Land the maintained proof disposition for the two remaining landing specs.","rationale":"Runner cutover removes the legacy execution path. The developer split these two specs out of SEED-413#landing-capture-evidence-via-vitest, and this supplier owns them before that removal.","condition":"The proof disposition for one-shot-landing-capture-admission and one-shot-landing-recovery-retention is published, and those surviving product-unit cases no longer require the legacy backend runner.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** Maintainers running Dashboard Backend Test locally or in CI
  get one Node Vitest execution path with the same selection, sharding,
  timing, failure and proof-record contracts.
- **Evaluation.** A full backend selection contains every surviving unit
  check on Vitest, with each former legacy observation accounted for.
  A filtered or sharded run reports the right cases and times. A deliberate
  failing specimen is carried in the expected proof record and retains its
  diagnostics.
- **Boundary.** Own the remaining Playwright launch-options runner specimen
  if still present and the four `start-origin-*` private fixture contracts.
  Replace harness contracts still in use and retire cases proving removed
  setup. Every `runtime/` spec already runs on Node Vitest after
  [fast runtime cases](https://github.com/terryyin/open-dough/blob/7fdf8e265edfb72ded348f3845080a186f5a39f1/.planning/slice-plans/879-prove-runtime-in-fast-unit-cases/PLAN.md). Remove the backend Playwright config, the backend dual-runner
  path and unused backend request/server wrappers. Keep test contracts shared
  by frontend or E2E until their own last consumer is gone. Own the private
  stand-in fixture and runner process teardown in `observation/`
  (`private-http-stand-in-runner` and `run-processes`). The three other
  `observation/` specs that the frontend runner retirement moved
  (`control-reachability-observation`, `observation-measurements` and
  `touch-reading-observation`, 11 cases) prove Playwright-only helpers that
  E2E and backend page objects use; give them a home that keeps that proof.
- **Prerequisite.** The product stories in the coverage map, attachment admission and the
  repeat correction supply the product-proof disposition needed before
  removing the legacy runner. Recount from fetched trunk and account for
  all survivors, including any that were added after the split.
- **Effort hypothesis.** M to L, low confidence, assuming product legacy
  specs have reached their named owners before cutover.
- **Safe stopping point.** The standalone backend command and CI producer both
  run on Node Vitest, with full selection and proof-record discrimination
  rechecked and the legacy backend entry point removed.
- **Conversion learnings.** From the configuration and serving migration
  (27 November 2026):
  - Vitest's `expect.poll` waits 1 s by default, not Playwright's 5 s.
  - A hook timeout cannot be overridden here, so start expensive shared
    servers lazily inside each test, bounded by that test's own timeout.
  - Shared support asserts with `node:assert`, not Playwright `expect`, so
    both runners can use it.
  - `Distribution/tests/test-runner/dashboard-concurrent-runs.sh` now judges
    its Vitest sample by proof record and standard error, not silence.

<a id="backend-vitest-replacement-coverage"></a>

#### Backend Vitest coverage and order

Developers need the current mixed-runner backend tests to become fast,
compile-time-checked evidence without losing native, Git, filesystem or
process behavior. Manual spot checks would leave routine regression proof to
the developer. Deferring keeps useful checks but prolongs their setup cost.
An import-only migration would retain expensive HTTP and worker setup and
move the same tests twice. These stories use typed production answers, kept records, and real
collaborators at the boundary whose behavior the case observes.

The maintained `groupFiles(backendGroup)` selector at `1e0e1f876` on
25 November 2026 counted 592 backend specs, 307 Playwright and 285 Vitest.
The 307 paths were launches 91, observation 54, sessions 50, runtime 39,
Review 31, Intent 17, configuration 13, and terminals 12. The later print
from the same selector at `43b6506e7` found 607 paths overall, 369 Vitest
and 238 Playwright. Its updated published-read inventory was 57 observation,
33 Review, 17 Intent and six selected launch paths on Playwright. Allocate legacy
paths in the following order so each has one owner. A surviving file can be
converted, consolidated with a named proof owner, moved to the correct suite,
or removed once its behavior or duplicate is accounted for.

| Selection at the recount | Proof disposition owner |
| --- | --- |
| Two `launch-attachment-*` specs | [Attachment admission](https://github.com/terryyin/open-dough/blob/ee8d963f593e06a2a2ca518b8c4072e888b8bae6/.planning/slice-plans/842-prove-launch-attachment-admission-on-vitest/PLAN.md), completed on Node Vitest |
| Three `agent-launch-follow-up-notes*` specs, plus the two Vitest Story Notes pilot specs | [Story Notes](https://github.com/terryyin/open-dough/blob/dec37b6b829b7b5d20a57df4a3775e9c6a015faa/.planning/slice-plans/845-prove-story-notes-and-follow-up-delivery-on-vitest/PLAN.md), completed on Node Vitest with Cursor confirmation in E2E |
| Six `agent-launch-follow-up-{file-admission,file,landed-comparison-admission,published-range-admission,published-sessions,selection}` specs | [Published Follow up evidence](https://github.com/terryyin/open-dough/blob/c57304660d75709c648e3129d8cf175f393b1a93/.planning/slice-plans/859-prove-published-follow-up-evidence-on-vitest/PLAN.md), completed on Node Vitest; the two Intent browser journeys keep the receipt |
| `agent-launch-options-rules.spec.ts` | [Runner cutover](#retire-legacy-dashboard-backend-runner), while it is a runner specimen |
| Eight launch admission and settlement spec paths | [Launch admission and settlement](https://github.com/terryyin/open-dough/blob/420905723de59e71180451879726f684dcc7915e/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-starts-and-recovery-on-vitest) |
| Six launch recovery, worker, change and drain specs | [Worker recovery and drain](https://github.com/terryyin/open-dough/blob/23e911e465339f1b371fd9e36cc99a583c580ac1/.planning/slice-plans/857-prove-launch-worker-recovery-on-vitest/PLAN.md), completed on Node Vitest with native receipt, server death and preview replacement in E2E |
| 15 installed execution and refinement specs | [Installed story starts](https://github.com/terryyin/open-dough/blob/79475eaef07720be5bdd25722433060d62f8a19a/.planning/slice-plans/847-prove-installed-story-starts-on-vitest/PLAN.md), completed on Node Vitest with native dispatch and restart in E2E |
| 18 workspace and scheduled launch specs, plus the cutover's later `admitted-session-duplicate.spec.ts` | [Session workspace choices](https://github.com/terryyin/open-dough/blob/daea1238c354addf980ff601d7b794fe4523c927/.planning/slice-plans/848-prove-session-workspace-starts-on-vitest/PLAN.md), completed on Node Vitest, including the isolated Codex case and restored observations in [plan 854](https://github.com/terryyin/open-dough/blob/cfd4dcfac7e06fa70e73be54cca2ad6626b1ab36/.planning/slice-plans/854-restore-session-workspace-vitest-proof/PLAN.md) |
| 15 native dispatch and first-input specs | [Host choices and first input](https://github.com/terryyin/open-dough/blob/eac4d5e9e4041f64f603a5afc08378552a9c433c/.planning/slice-plans/849-prove-native-first-input-on-vitest/PLAN.md), completed on Node Vitest with worker shutdown and restart in E2E |
| 6 ordinary follow-up context specs | [Prove retained follow-up context in Node Vitest](https://github.com/terryyin/open-dough/blob/76b599da18dca0da2499f87944e2c6020f4f0807/.planning/slice-plans/850-prove-follow-up-context-on-vitest/PLAN.md), completed on Node Vitest |
| 7 retained launch record specs | [Retained launch records](https://github.com/terryyin/open-dough/blob/29e3287e862e5d5415d32653b3e71c91287b90a8/.planning/slice-plans/851-prove-kept-launch-records-on-vitest/PLAN.md), completed on Node Vitest; the shared-machine spec's catalog fixture checks moved to [runner cutover](#retire-legacy-dashboard-backend-runner) |
| Four `start-origin-{default,demand,isolation,private}` specs | [Runner cutover](#retire-legacy-dashboard-backend-runner), preserving private installed fixture behavior wherever it remains in use |
| 14 Done, stop, delete and reopen specs | [Marking sessions done, stopping, deleting and reopening](https://github.com/terryyin/open-dough/blob/499d3b82bfe3b987b927c3f77aaece6d0f68fd2d/.planning/slice-plans/867-prove-marking-sessions-done-on-vitest/PLAN.md), completed on Node Vitest with the terminal and deletion journeys retained in E2E |
| 11 completion reporting specs | [Session completion reporting](https://github.com/terryyin/open-dough/blob/1308a09321731e3b91077cd93968609cecf3c803/.planning/slice-plans/870-prove-session-completion-reporting-on-vitest/PLAN.md), completed on Node Vitest with the HTTP report, real hosts and receivers in E2E |
| Nine observation, alert and replay specs | [Native session observation and alerts](https://github.com/terryyin/open-dough/blob/0e82130ff6693e0f9a7b936aa8871aacb6ebbfee/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-observation-on-vitest) |
| Five Claude and Codex terminal attach specs | [Terminal attach](https://github.com/terryyin/open-dough/blob/0f91c70c84ffdbcd0d79126cdb741b4c2879f236/.planning/slice-plans/871-prove-terminal-attach-on-vitest/PLAN.md), completed on Node Vitest |
| Six Cursor turn specs | [Cursor turns](https://github.com/terryyin/open-dough/blob/aa6ee4483c067e5ab32541ab8e76a7e4e9968c1f/.planning/slice-plans/872-prove-cursor-turns-on-vitest/PLAN.md), completed on Node Vitest |
| Seven Cursor runner specs | [Cursor runner lifecycle](https://github.com/terryyin/open-dough/blob/4e89cf93f9664722e1ba16ef786cc6472c45c3d1/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-runner-lifecycle-on-vitest) |
| Nine retention, one-shot start and input specs | [Session retention, one-shot starts and input](https://github.com/terryyin/open-dough/blob/6656107c8ab9b33e998f6393e5df4491bc74449d/.planning/slice-plans/874-prove-session-retention-and-input-on-vitest/PLAN.md), completed on Node Vitest with browser gestures, voice capture and visible Done retained in E2E |
| Eleven Playwright Intent paths named in the [repeat proof selection](../slice-plans/607-close-landed-ci-repeat-check-gaps/proof-selection.txt) | [Automatic repeat correction](SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps), including its failure and load proof |
| 12 observation Playwright paths | [Published read admission in Node Vitest](https://github.com/terryyin/open-dough/blob/ebdf4ebac57a7d7cd41172def1b8089a2d4fd455/.planning/slice-plans/860-prove-published-read-admission-on-vitest/PLAN.md#final-family-measurement) |
| 15 observation Playwright paths | [Prove published refresh lifecycle in Node Vitest](https://github.com/terryyin/open-dough/blob/1c16742096a870ab1cb988b9757c1b3b64c3fad9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-refresh-lifecycle-via-vitest), completed on Node Vitest for retained answers and cross-revision reuse; revision checks, shared listings, and streams stay with trunk |
| 23 observation Playwright paths | [Authenticated GitHub observation in Node Vitest](https://github.com/terryyin/open-dough/blob/71cc76188db2356fd0f4cd2f064cfd27be95c037/.planning/slice-plans/862-prove-authenticated-github-observation-on-vitest/PLAN.md#local-gate-and-delivery) for ten paths and the delivered cases of two shared paths; [Prove GitHub request lifetime and shared ownership in Node Vitest](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest) for the delivered lifetime, owner, and admission proofs; [Prove bounded GitHub failure evidence in Node Vitest](#github-failure-evidence-via-vitest) for the remaining diagnostic and incident paths of that 13 |
| 21 review Playwright paths | [Published Review comparisons in Node Vitest](https://github.com/terryyin/open-dough/blob/cc7802ace20bd4475751c5e75713d983290607e5/.planning/slice-plans/863-prove-published-review-comparisons-on-vitest/PLAN.md#proof-and-local-gate), completed on Node Vitest with three Review journeys retained in E2E |
| 10 review Playwright paths | [Prove retained landing capture in Node Vitest](https://github.com/terryyin/open-dough/blob/079e46bf6b7d47136c435480541b9b8decd2cc29/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest) |
| 2 review Playwright paths, `one-shot-landing-capture-admission` and `one-shot-landing-recovery-retention` | [Prove the remaining landing capture cases in Node Vitest](#remaining-landing-capture-via-vitest)
| 6 intent Playwright paths | [Prove published Intent evidence in Node Vitest](#published-intent-evidence-via-vitest) |
| 2 observation Playwright paths | [Dashboard machine observations in Node Vitest](https://github.com/terryyin/open-dough/blob/acf16a47afc535fd6ddc787ee13c116b723a8e72/.planning/slice-plans/866-prove-machine-observation-on-vitest/PLAN.md#final-comparison), completed on Node Vitest with the Sessions sidebar retained in E2E |
| Five observation harness specs | [Runner cutover](#retire-legacy-dashboard-backend-runner) |
| 13 configuration specs and nine product-facing runtime specs listed below | [Configuration and serving](https://github.com/terryyin/open-dough/blob/13d7e049249851833514e2eb598eacb022d34fba/.planning/slice-plans/868-prove-dashboard-configuration-and-serving-on-vitest/PLAN.md), completed on Node Vitest |
| Other 30 runtime specs, which prove test infrastructure, and the speed of all runtime specs | [Prove Dashboard runtime behavior in fast unit cases](https://github.com/terryyin/open-dough/blob/7fdf8e265edfb72ded348f3845080a186f5a39f1/.planning/slice-plans/879-prove-runtime-in-fast-unit-cases/PLAN.md), completed on Node Vitest |

The nine product-facing runtime specs are `boundary-server`,
`dev-server-cache-ownership`, `production-deployment`,
`production-qualification`, `production-update-selection`,
`production-watcher-preview`, `production-watcher-refusals`,
`production-watcher-setup-lifetime`, and `serving-modes`. Use the
same distinction for newly added runtime cases according to what they observe.

Story Notes used explicit store inputs and retained records to preserve
receiving-input and note-version observations through typed operations.
Launch and session families carry the largest historical setup cost.
Published Follow up can move independently. Recount the remaining read
families against the local-Git publications that affect their boundaries.
Follow the repeat correction with disposition of its residual Intent
unit cases. Runner cutover is last. When pausing for product work,
defer cutover first. Each earlier outcome can stop safely with the mixed
runner still active.

Measure each selected family with the maintained command under comparable
conditions before and after. Record per-case times against roughly 100 ms,
counts, summed case time, elapsed selection time, and the cost and named
owner of any proof moved to E2E. Preserve distinct failures and interactions,
compose state with MakeMe, add zero request or server wrappers to test support,
and remove those with no remaining caller. Recount each boundary before
refinement. The remaining unrefined product scopes are effort hypotheses. The old 14–25 active-hour estimate for the whole
remainder assumed per-file migrations. At `07435ba0f` the selector picked 592 backend specs (305 Playwright and
287 Vitest), including 89 launch Playwright specs. The original 79 launch
specs spanned independent proof outcomes and exceeded one eight-slice plan.
The six launch stories above account for 75 product specs. The other four
exercise the private test-origin builder (installed fixture source, object
isolation, failure cleanup and copy ownership), so runner cutover owns their
disposition. Check those fixture contracts at their surviving consumers.
Reconcile landed product work, consolidate equivalent assertions, and retain
actual process proof where its result requires it.

The original launch selection at `07435ba0f` excluded notes, published
follow-up cases, attachments, and the options specimen. The maintained
backend command with one worker passed 271 Chromium and 78 Node cases on
their first attempt. It took 1,046.47 s wall and 972.027 s summed case time.
The per-story plans carry the relevant excerpts. Take fresh scoped
comparisons for execution under comparable load.

Earlier direct conversion reduced summed case time from 37.308 s to 31.758 s
while mixed-engine wall time rose from 36.842 s to 40.582 s. The typed Usage
History importer reduced focused elapsed time from 88.701 s to 36.389 s and
CLI starts from 288 to six. Keep both measures. The
[original remainder](https://github.com/terryyin/open-dough/blob/1e0e1f8767e7cebaba46182d141d75d7fb026525/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#finish-backend-vitest-renovation-after-launch-attachments)
retains the earlier family counts, timing samples, overlap analysis and
links to completed proof.
