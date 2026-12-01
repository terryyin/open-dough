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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/891-prove-bounded-github-failure-evidence-on-vitest/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"41562c1f13d227f18c6bf54b4d7b63cfa5a82e3ee69bf53468ad89e4306bb676","plan":"ae9bf0b9a47996772520f5fac05aa83d9540960d25844dadafa952be936e130a"}}
```

- **Goal.** Dashboard and CI maintainers get fast Node Vitest feedback that
  authenticated GitHub reads leave bounded, safe evidence of their failures.
  This removes the family's last Chromium backend cases and so supplies the
  [runner cutover](#retire-legacy-dashboard-backend-runner).
- **Scope.** The seven `dashboard/backend-tests/observation/` specs still on
  the legacy runner at the 1 December 2026 recount (`c20edc5a5`, 15 cases):
  `authenticated-read-diagnostics{,-bounds}` and
  `authenticated-read-incident-record{,-bounds,-lifecycle,-restart,-stalls}`.
  - Prove the failure diagnostic, its newest-100 and safe-metadata bounds,
    attribution to the admitted pin, and the oversized-answer incident record
    in process over Node HTTP. Start no dashboard server for these cases.
  - Keep real dashboard processes where the observation is about processes:
    the record across a replaced server, the record's bounds across writers,
    clean close and a killed process, the in-place restart, and stalls.
  - Retire the three diagnostics cases that the delivered
    `authenticated-read-diagnostics-admission-node` spec already proves:
    the empty history, the refusals, and the production mount.
  - Lifetime, shared ownership and diagnostic admission were delivered by
    [GitHub request lifetime and shared ownership](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest).
- **Exclusions.** The other observation specs, which belong to
  [shared GitHub reads and the revision stream](#shared-github-reads-and-revision-stream-via-vitest),
  and the runner removal.
- **Key examples.**
  - Two readers wait on one admitted shared read and GitHub refuses it. The
    diagnostic read lists one entry with its cause, status and admitted pin.
    A reader that leaves early adds no entry.
  - After 101 failures, the history keeps the newest 100 of that source.
    Another source's list stays empty. Malformed, oversized or secret-like
    request metadata never appears.
  - GitHub answers an admitted read with more than the output bound. The
    incident history records the source, the cause `output-bound` and a
    local failure, with no status, no rate limit and no secret.
  - A replacement dashboard on the same machine lists the earlier process's
    failures, newest first, with their attribution. It reads a cleanly closed
    process as ended and a killed one as lost, and keeps the two instances
    of an in-place restart apart.
  - Stalls past the third in one window are folded into one entry, which is
    written on close.
- **Replacement trace.** Split at delivered slice 5 from
  SEED-413#github-request-lifetime-and-evidence-via-vitest
  ([plan 890](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/slice-plans/890-prove-github-request-lifetime-and-evidence-on-vitest/PLAN.md)).

**Plan.** [Prove bounded GitHub failure evidence in Node Vitest](../slice-plans/891-prove-bounded-github-failure-evidence-on-vitest/PLAN.md)

<a id="shared-github-reads-and-revision-stream-via-vitest"></a>

### Prove shared GitHub reads and the revision stream in Node Vitest

**Identity:** SEED-413#shared-github-reads-and-revision-stream-via-vitest
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/936-prove-shared-github-reads-and-revision-stream-on-vitest/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"737ceb57d185ca7c8ff0a9b97df19c96895016ac8551a9c947334139c73e0011","plan":"db682c6bdf6eb84e2ff2b0abd765ab10733552d9dae3adee5fe109aeaa5956b5"}}
```

- **Goal.** Give Dashboard maintainers fast Node Vitest feedback on shared
  authenticated GitHub reads, verified Git refreshes, and revision-stream
  delivery. The backend runner cutover can then remove the legacy runner
  without losing this family's product proof.
- **Scope.** The fetched trunk at `beb694e309` selects 28 legacy cases across
  12 specs in `dashboard/backend-tests/observation/`:
  `authenticated-read-{plugin-hooks,revision-check,revision-stream,revision-stream-reviews,revision-stream-setup-departure,shared-failures,shared-trunk,shared-waiters,shutdown,subprocess-lifecycle,turns,verified-branches}`.
  Consolidate duplicate lifetime cases into the existing Node proof and
  move each remaining observation to Node Vitest. Use typed production
  entry points for read outcomes where they carry the promise. Keep actual
  sockets, Git, files, or child processes where the assertion depends on
  them. Preserve the Dashboard's behavior and the separate end-to-end
  journeys. The stream work carries forward the remaining
  [published refresh lifecycle proof](https://github.com/terryyin/open-dough/blob/1c16742096a870ab1cb988b9757c1b3b64c3fad9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-refresh-lifecycle-via-vitest).
  [Bounded diagnostic evidence](#github-failure-evidence-via-vitest),
  [routed origins](#routed-origin-ci-and-start-origins-via-vitest), and
  [runner retirement](#retire-legacy-dashboard-backend-runner) each have
  their own story.
- **Key examples.**
  - Two requests share a held pinned GitHub read. One departure leaves
    its peer's answer live. Last departure or timeout ends the child, and
    the next request gets a fresh answer. Closing the Dashboard ends
    active and queued work while clients are still connected.
  - Overlapping Board opens share one verified trunk check and its ask
    time. Streams and an ordinary HTTP check can share a check, while
    a fresh HTTP check waits for the next observation. Closing the
    Dashboard during a held Git transfer ends the transfer and settles the
    waiting open.
  - A branch that moves during fetch keeps its former confirmation until
    a later verified check. A failed probe preserves a deleted branch's
    last confirmation until origin confirms its absence. Origin outage,
    credential refusal, and confirmation-write failure keep their distinct
    answers and preserve the last durable confirmation.
  - An admitted stream sends an uncacheable SSE response and its first
    event promptly, including in preview with gzip accepted. Invalid reads
    and cross-site opens are refused before upstream work. After admission
    one departing stream leaves the other's cadence live. A departure or
    boundary close during held setup leaves no observation for that open.
  - With review frames requested, two streams receive the initial state and
    the next saved change in order. A refused save adds no frame and a
    stream that omitted the review request receives revision answers alone.
- **Split.** Terry split this out of the runner cutover on 1 December 2026.

<a id="routed-origin-ci-and-start-origins-via-vitest"></a>

### Prove routed-origin CI reads and session start origins in Node Vitest

**Identity:** SEED-413#routed-origin-ci-and-start-origins-via-vitest
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/937-prove-routed-origin-ci-reads-and-session-start-origins-on-vitest/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"5055d46b8fe178930dfad78cff300cefc30242b9d2ca6004c23d3a77fd92650c","plan":"f61b9dd07e38d6d78ab5231b4677801a22e6219fa85d21d1864e8157fbbf220d"}}
```

- **Goal.** Give Dashboard maintainers fast, typed Node Vitest feedback for
  Intent's routed-origin CI reads, native Start handoffs, and the installed
  private Git origins that make those starts testable. Clear this portion of
  the legacy backend runner's product and fixture coverage for the cutover.
- **Scope.** Migrate the 11 specs selected on fetched trunk on 1 December 2026
  (19 legacy cases). The five Intent specs are
  `intent-ci-status-{shared-refresh,story-branch}`,
  `ci-comparison-mounted-{review,taken-branch}`, and `ci-history-mounted-review`.
  Use the verified-origin proof in
  `review/shared-origin-trunk-required-branch.spec.ts` as the reference for
  real Git coverage and make `followUpContextInput` require its owner's
  `ProjectRefresh`. The native handoff specs are
  `agent-launch-start-session-{handoff-cursor,landing-policy}`. The installed
  origin specs are `start-origin-{default,demand,isolation,private}`.
  Preserve fixture source, object isolation, failure cleanup, and copy
  ownership wherever the fixture serves existing cases. Runner retirement,
  other backend families, and released-installation provenance each have
  their own stories.
- **Key examples.**
  - While a Board open holds a verified trunk transfer, a cold CI status
    joins it and answers from the verified history. Kept and malformed reads
    start no new origin work. An off-watch branch is judged at its covered
    head, follows a later push, and distinguishes deletion from an outage.
  - With the execution checkout absent, a Done comparison and selected
    range use exact Git and Actions evidence from Review. An off-watch Taken
    comparison obtains the recorded branch and its claim parent from one
    answering snapshot. A claim that changes during verification cannot be
    paired with the old branch. A named retained history uses Review's Git
    order with origin offline, even when all build times tie.
  - A blank auto-land Start gives only its bound Codex thread or Cursor
    Shell hook the handoff. Review mode and a non-blank Start give no ready
    handoff. An isolated Start lands through the installed delivery command,
    retains the accepted comparison and reports to its bound session.
  - A default origin starts from the installed skills and an empty valid
    backlog. Described, kept, and run-wide origins retain their named
    revisions in private copies. Editing, publishing, or removing one copy
    leaves its peers usable. Fresh preparation reads current working-tree
    skills. A failed preparation or initialization cleans its own state
    while a completed peer remains usable, with the original error visible.
- **Split.** Terry split this out of the runner cutover on 1 December 2026.

<a id="retire-legacy-dashboard-backend-runner"></a>

### Run the entire Dashboard backend unit suite on Node Vitest

**Identity:** SEED-413#retire-legacy-dashboard-backend-runner
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-413#retire-legacy-dashboard-backend-runner","dependencies":[{"supplier":{"identity":"SEED-413#shared-github-reads-and-revision-stream-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#shared-github-reads-and-revision-stream-via-vitest"},"implementation":"Land the maintained proof disposition for the shared GitHub read and revision stream specs.","rationale":"Runner cutover removes the legacy execution path. Terry split these product specs into this supplier, which owns their disposition before that removal.","condition":"No shared GitHub read or revision stream unit case in this supplier's scope depends on the legacy backend runner.","state":"waiting"},{"supplier":{"identity":"SEED-413#routed-origin-ci-and-start-origins-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#routed-origin-ci-and-start-origins-via-vitest"},"implementation":"Land the maintained proof disposition for the routed-origin CI, blank Start handoff and start origin specs.","rationale":"Runner cutover removes the legacy execution path. Terry split these product specs into this supplier, which owns their disposition before that removal.","condition":"No routed-origin CI, blank Start handoff or start origin unit case in this supplier's scope depends on the legacy backend runner.","state":"waiting"},{"supplier":{"identity":"SEED-413#github-failure-evidence-via-vitest","href":"seeds/SEED-413-renovate-dashboard-unit-tests.md#github-failure-evidence-via-vitest"},"implementation":"Land the maintained proof disposition for bounded GitHub failure evidence.","rationale":"Runner cutover removes the legacy execution path. This supplier took the diagnostic and incident record specs at the split of SEED-413#github-request-lifetime-and-evidence-via-vitest and owns their disposition before that removal.","condition":"No GitHub diagnostic or incident record unit case in this supplier's scope depends on the legacy backend runner.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/934-run-the-entire-dashboard-backend-unit-suite-on-vitest/PLAN.md","assessment":"not-ready","reasons":["Slice 6 premise unobserved: no controlled run of runDashboardGroup (with a controlled Vitest config and probe spec, and Vitest module resolution) has been made in the Distribution local-test-suite fixture repository, so the backend full-suite admission proof's route and sizing are unsettled."],"basis":{"document":"03bd33c3ae30581a2e4d8027617578be84e50930dd1354ef6d6cf01aaab8dbe2","plan":"8282e171a4414f7276210adab762114acd2b8efd52f317dfae28f8b358861217"}}
```

- **Goal.** Maintainers running Dashboard Backend Test locally or in CI
  get one Node Vitest execution path, with the same selection, sharding,
  timing, failure and proof-record contracts, and no legacy runner left for
  new backend specs to land on.
- **Scope.** After the suppliers below land, recount from fetched trunk. The
  1 December 2026 recount left this story seven legacy specs (about 27 cases)
  that prove the runner or its fixtures rather than product behavior:
  - the `launches/agent-launch-options-rules` runner specimen that
    `intent/proof-record-entry.spec.ts` and
    `test-support/support/groupRunnerExamples.ts` name;
  - the `intent/landed-ci-server-lifetime` fixture-lifetime case;
  - the private stand-in fixture and runner process teardown,
    `observation/private-http-stand-in-runner` and `observation/run-processes`;
  - `observation/{control-reachability-observation,observation-measurements,touch-reading-observation}`,
    which prove Playwright-only helpers that E2E and backend page objects
    use. Give them a home that keeps that proof.

  Replace harness contracts still in use and retire cases that prove removed
  setup. Remove the backend Playwright config, its global setup, the backend
  dual-runner path in the backend command and CI producer, and backend
  request and server wrappers left without a caller. Keep test contracts that
  frontend or E2E still share until their own last consumer is gone. Any
  legacy backend spec added after the recount without another owner is
  converted here.
- **Exclusions.** Product specs owned by the suppliers below; the frontend
  and E2E runners.
- **Key examples.**
  - The unfiltered backend command lists every backend spec as Node Vitest.
    Its proof record carries each case with its time, and nothing starts
    Chromium for the backend group.
  - A spec filter, or a CI shard of the `dashboard-backend` job, runs exactly
    its matched cases. The shards together select the full suite once, and
    spec times attribute each case to its file.
  - A deliberate failing specimen fails the command. The proof record carries
    it as failed with its diagnostics.
  - A backend spec written against the Playwright fixtures after cutover
    fails the backend run instead of going unselected, because a silently
    skipped case loses its proof.
- **Prerequisite.** The product stories in the coverage map and the repeat
  correction supply the product-proof disposition before the legacy runner
  is removed. Three remain: the
  [GitHub failure evidence](#github-failure-evidence-via-vitest),
  [shared GitHub reads and the revision stream](#shared-github-reads-and-revision-stream-via-vitest)
  and [routed-origin CI and start origins](#routed-origin-ci-and-start-origins-via-vitest).
- **Effort hypothesis.** M, medium confidence, assuming the suppliers land
  their product specs first.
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

**Plan.** [Run the entire Dashboard backend unit suite on Node Vitest](../slice-plans/934-run-the-entire-dashboard-backend-unit-suite-on-vitest/PLAN.md)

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
| Four `start-origin-{default,demand,isolation,private}` specs and the two blank Start handoff specs `agent-launch-start-session-{handoff-cursor,landing-policy}` | [Routed-origin CI and start origins](#routed-origin-ci-and-start-origins-via-vitest), preserving private installed fixture behavior wherever it remains in use |
| 14 Done, stop, delete and reopen specs | [Marking sessions done, stopping, deleting and reopening](https://github.com/terryyin/open-dough/blob/499d3b82bfe3b987b927c3f77aaece6d0f68fd2d/.planning/slice-plans/867-prove-marking-sessions-done-on-vitest/PLAN.md), completed on Node Vitest with the terminal and deletion journeys retained in E2E |
| 11 completion reporting specs | [Session completion reporting](https://github.com/terryyin/open-dough/blob/1308a09321731e3b91077cd93968609cecf3c803/.planning/slice-plans/870-prove-session-completion-reporting-on-vitest/PLAN.md), completed on Node Vitest with the HTTP report, real hosts and receivers in E2E |
| Nine observation, alert and replay specs | [Native session observation and alerts](https://github.com/terryyin/open-dough/blob/0e82130ff6693e0f9a7b936aa8871aacb6ebbfee/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-native-session-observation-on-vitest) |
| Five Claude and Codex terminal attach specs | [Terminal attach](https://github.com/terryyin/open-dough/blob/0f91c70c84ffdbcd0d79126cdb741b4c2879f236/.planning/slice-plans/871-prove-terminal-attach-on-vitest/PLAN.md), completed on Node Vitest |
| Six Cursor turn specs | [Cursor turns](https://github.com/terryyin/open-dough/blob/aa6ee4483c067e5ab32541ab8e76a7e4e9968c1f/.planning/slice-plans/872-prove-cursor-turns-on-vitest/PLAN.md), completed on Node Vitest |
| Seven Cursor runner specs | [Cursor runner lifecycle](https://github.com/terryyin/open-dough/blob/4e89cf93f9664722e1ba16ef786cc6472c45c3d1/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-cursor-runner-lifecycle-on-vitest) |
| Nine retention, one-shot start and input specs | [Session retention, one-shot starts and input](https://github.com/terryyin/open-dough/blob/6656107c8ab9b33e998f6393e5df4491bc74449d/.planning/slice-plans/874-prove-session-retention-and-input-on-vitest/PLAN.md), completed on Node Vitest with browser gestures, voice capture and visible Done retained in E2E |
| Eleven backend Intent paths in the [repeat proof selection](https://github.com/terryyin/open-dough/blob/cab1462759ae5824958396f60da8b2b33570181b/.planning/slice-plans/607-close-landed-ci-repeat-check-gaps/proof-selection.txt) | [Automatic repeat correction](https://github.com/terryyin/open-dough/blob/cab1462759ae5824958396f60da8b2b33570181b/.planning/seeds/SEED-324-landed-ci-repeat-checks-under-high-load.md#close-landed-ci-repeat-check-gaps) owns 47 Node Vitest cases and the accepted load proof. [Runner cutover](#retire-legacy-dashboard-backend-runner) owns the remaining `landed-ci-server-lifetime` fixture case. The six browser specs retain their E2E owners. |
| 12 observation Playwright paths | [Published read admission in Node Vitest](https://github.com/terryyin/open-dough/blob/ebdf4ebac57a7d7cd41172def1b8089a2d4fd455/.planning/slice-plans/860-prove-published-read-admission-on-vitest/PLAN.md#final-family-measurement) |
| 15 observation Playwright paths | [Prove published refresh lifecycle in Node Vitest](https://github.com/terryyin/open-dough/blob/1c16742096a870ab1cb988b9757c1b3b64c3fad9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#published-refresh-lifecycle-via-vitest), completed on Node Vitest for retained answers and cross-revision reuse; the surviving revision check and stream specs moved to [shared GitHub reads and the revision stream](#shared-github-reads-and-revision-stream-via-vitest) |
| 23 observation Playwright paths | [Authenticated GitHub observation in Node Vitest](https://github.com/terryyin/open-dough/blob/71cc76188db2356fd0f4cd2f064cfd27be95c037/.planning/slice-plans/862-prove-authenticated-github-observation-on-vitest/PLAN.md#local-gate-and-delivery) for ten paths and the delivered cases of two shared paths; [Prove GitHub request lifetime and shared ownership in Node Vitest](https://github.com/terryyin/open-dough/blob/489d36d1a027b1203366ac5eca2574a6e13bbdf9/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#github-request-lifetime-and-evidence-via-vitest) for the delivered lifetime, owner, and admission proofs; [Prove bounded GitHub failure evidence in Node Vitest](#github-failure-evidence-via-vitest) for the remaining diagnostic and incident paths of that 13 |
| 12 observation Playwright paths still on the legacy runner at the 1 December 2026 recount, listed in that story | [Shared GitHub reads and the revision stream](#shared-github-reads-and-revision-stream-via-vitest) |
| 21 review Playwright paths | [Published Review comparisons in Node Vitest](https://github.com/terryyin/open-dough/blob/cc7802ace20bd4475751c5e75713d983290607e5/.planning/slice-plans/863-prove-published-review-comparisons-on-vitest/PLAN.md#proof-and-local-gate), completed on Node Vitest with three Review journeys retained in E2E |
| 10 review Playwright paths | [Prove retained landing capture in Node Vitest](https://github.com/terryyin/open-dough/blob/079e46bf6b7d47136c435480541b9b8decd2cc29/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#landing-capture-evidence-via-vitest) |
| 2 review Playwright paths, `one-shot-landing-capture-admission` and `one-shot-landing-recovery-retention` | [Prove the remaining landing capture cases in Node Vitest](https://github.com/terryyin/open-dough/blob/ed5e110964c82617a106b1c8bd181bb426088d11/.planning/slice-plans/895-prove-remaining-landing-capture-on-vitest/PLAN.md), completed on Node Vitest
| Six published Intent paths | [Published Intent evidence](https://github.com/terryyin/open-dough/blob/f7db4c7859c85b42732529d352997ab00d151213/.planning/slice-plans/865-prove-published-intent-evidence-on-vitest/PLAN.md#final-family-measurement), completed with all 26 cases on Node Vitest and the browser journeys in E2E |
| 2 observation Playwright paths | [Dashboard machine observations in Node Vitest](https://github.com/terryyin/open-dough/blob/acf16a47afc535fd6ddc787ee13c116b723a8e72/.planning/slice-plans/866-prove-machine-observation-on-vitest/PLAN.md#final-comparison), completed on Node Vitest with the Sessions sidebar retained in E2E |
| Five observation harness specs | [Runner cutover](#retire-legacy-dashboard-backend-runner) |
| 13 configuration specs and nine product-facing runtime specs listed below | [Configuration and serving](https://github.com/terryyin/open-dough/blob/13d7e049249851833514e2eb598eacb022d34fba/.planning/slice-plans/868-prove-dashboard-configuration-and-serving-on-vitest/PLAN.md), completed on Node Vitest |
| Other 30 runtime specs, which prove test infrastructure, and the speed of all runtime specs | [Prove Dashboard runtime behavior in fast unit cases](https://github.com/terryyin/open-dough/blob/7fdf8e265edfb72ded348f3845080a186f5a39f1/.planning/slice-plans/879-prove-runtime-in-fast-unit-cases/PLAN.md), completed on Node Vitest |
| Five mounted routed-origin Intent specs SEED-435 added on Playwright: `intent-ci-status-shared-refresh`, `intent-ci-status-story-branch`, `ci-comparison-mounted-review`, `ci-comparison-mounted-taken-branch` and `ci-history-mounted-review`, following the Vitest pattern of `review/shared-origin-trunk-required-branch.spec.ts`. Also make `followUpAdmission.ts`'s `ProjectRefresh` argument required so a production caller cannot silently lose the shared refresh | [Routed-origin CI and start origins](#routed-origin-ci-and-start-origins-via-vitest) |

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
