# Back up and restore dashboard data

**Identity:** SEED-361#back-up-and-restore-dashboard-data
**Source:** [Story](../../seeds/SEED-361-dashboard-data-backup.md#back-up-and-restore-dashboard-data)

## Goal and scope

A developer can recover the dashboard's saved projects, launch outcomes, usage
and durable local records after losing its data directory. They choose a private
destination in System settings, can back up immediately, and can see the
latest verified backup, its contents, and a failure that needs attention. When
configured, the running dashboard takes a due daily backup, including on
startup after time away. Seven verified copies are kept. Offline recovery
validates a selected archive and installs it into a clean directory.

The archive excludes credentials, backup destination settings and transient
operational state. The developer re-enters credentials and chooses a backup
destination after recovery. Repository workflow records remain on origin.
Review code and native session details are available from their existing
sources when those sources survive. A private destination on a separate
device can survive loss of the source disk. A destination on the same device
covers directory loss.

## Current decisions

- Terry approved the pattern from Pygardon's `database_snapshot.py` at
  `c3fd3e559`. Pygardon's source transaction is the consistent read, its
  unfinished name is the private stage, and its destination name is the
  publication point. Keep that sequence, including verification before
  publication. Coordinate Open Dough's file sets through their actual writers.
  One private, versioned manifest identifies the captured data and integrity
  checks. Use it to verify, list, retain, and restore the same backup.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
  and [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution).
  The dashboard owns backup of its local records. Git retains authority over
  assignments and published progress. The archive manifest is a backup
  contract around existing records and their schema owners.
- Reuse the existing [machine directory](../../../dashboard/server/machineHome.ts),
  [document locks](../../../dashboard/server/machineJsonLock.ts),
  [private replacement precedent](../../../dashboard/server/openAICredential.ts),
  [durable replacement sequence](../../../dashboard/server/durableJsonReplacement.ts),
  and the [background loop](../../../dashboard/server/repeatingCheck.ts).
  The store writers already own their serialization and recovery rules. A
  versioned, verified backup and an offline restore have no existing owner
  in Open Dough. Add these around the stores, with a single backup action
  shared by settings and scheduling. The background loop sequences one
  process only. Use cross-process exclusion with a due-time recheck inside it.
- Use the same lock as each linked file set's real write operation. Capture
  the launch and usage sets together once both are held and fix acquisition
  order. Stage data inside the coordination window and release locks before
  writing and verifying the destination archive. Capture independent settings
  as whole atomic documents. A due check uses the time of the latest verified
  backup, including a manual one. Work continues after an unavailable
  destination with a bounded retry on later checks.
- The production readers consume the recovered data. Use a dashboard entry
  point for manual backup and a command the developer can run before dashboard
  startup for recovery. Backups are scoped to this installation's managed
  set. Retention never removes unrelated files or another installation's
  backups from a shared destination.
- Follow the North Star's [testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support),
  [UI observation](../../NORTH-STAR.md#act-as-soon-as-the-page-allows), and
  [Vitest and Playwright roles](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e).
  Exercise real filesystem and server boundaries with a private temporary
  home. Replace only elapsed time with a controlled clock, and coordinate the
  real writers at their commit boundaries for race cases. Mount the settings
  interaction with a narrow typed source to observe status and recovery.
  Keep a browser-to-server round trip for the final entry-point proof.
  Follow the repository [test conventions](../../../AGENTS.md#test-automation)
  and [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Before any long local proof on macOS, verify AC power and run on an awake
  machine under `caffeinate -s -i`. Use
  `npm run --silent lint -- --authored &&` before a delegated focused runner.

## Decisive premises

Observed in the owned worktree at `300c293f6` on 2026-12-03.

| Consuming operation | Observation and consequence |
| --- | --- |
| The actual launch readers after an age-out write | A Node 24.21.0 scratch run with `--experimental-transform-types` called `replaceRecords` and `readLaunchHistory` in a synthetic home. Reading monthly history before the real writer moved a 31-day-old record and copying the active file afterward left the record absent from both copied stores. The source retained it. Slice 3 must coordinate the pair under the launch write boundary and verify recovered outcomes through the existing retained readers. |
| Current usage reader with a saved legacy manifest | In the same Node mode, read a paged manifest in a synthetic home, copied it, then migrated the source using `writeUsageHistory`. The source still returned the gap. The copied manifest failed in `readUsageHistory` because its required page had disappeared. Slice 4 guards capture against this real writer and proves saved token amounts independently of native logs. |
| Local directory publication for restore | A disposable Node 24.21.0 filesystem run in the worktree used `fs.promises.rename` on sibling directories. Rename into a nonempty target failed and preserved its file. Rename into an absent target published the stage, keeping directory mode 0700 and file mode 0600. Slice 2 proves the offline entry point and its validation and refusal around this operation. Scope uses an ordinary owner-controlled filesystem with private permissions and atomic sibling publication. No provider sync receipt is inferred. |

## Execution context

- Story Branch Mode in the established `back-up-and-restore-dashboard-data` worktree and `codex/back-up-and-restore-dashboard-data` branch. Publisher `dashboard-territory.local-open-dough`, author `Honoka-chan`, integration target `origin/main`, starting revision `5b925ef93`.
- Published claim and initial branch candidate `071e1a84700403f903e02672030b39aba7503a9a`. Locked Node 24.21.0 setup, dashboard typecheck and Chromium setup passed in this checkout.
- GitHub Actions `ci.yml` on `terryyin/open-dough` for the execution branch. Codex coordinator `honoka-backup-361`, stream `/tmp/dough-ci-501/watch-4nGYrP`, PID `63675`, session `52156`, cell `g102:13`.

## Ordered slices

### 1. Publish a verified private backup
Type: Behavior
Status: done

With saved project configuration and a private destination, capture the
configuration and inventory under a versioned manifest. Stage privately at the
destination, verify a complete readback, and publish under a unique final
name. The prior verified archive stays selectable when verification or an
interrupted publication fails. Reject a destination under the source data
directory so a loss cannot remove both. This and the following data slices
build the capture operation through its production Node boundary. System
settings exposes full backup after the inventory is complete.

Proof: Backend Vitest uses production backup and listing operations against a
private source and destination. Check both project documents, contents and
verification status, owner-only access, and predecessor preservation when the
filesystem refuses publication. A staged file alone must never be offered.
Accepted local proof: seven archive cases and 54 cases with the configuration and offline usage readers. Authored lint and dashboard typecheck passed. Records `slice-1-stage-verification`, `slice-1-publication`, and `slice-1-project-provenance` for the refactored reader.

### 2. Recover into a clean data directory
Type: Behavior
Status: done

With the dashboard stopped and a selected verified backup, the offline
command verifies manifest version, allowed relative destinations and contents
before publishing a private staged data directory. With an occupied target,
unexpected or duplicate entries, unsafe paths or links, corrupted bytes or
interruption, leave current data and the verified backup intact. Use a
same-parent stage and publish only after validation. Explain how to move a
damaged directory aside and retry with a clean target.

Proof: Backend Vitest invokes the real offline command against a private
HOME. A correct archive restores saved projects through normal project
initialization. Rejected archives and occupied targets leave a sentinel and
the earlier verified copy intact. Verify private modes after restore.
Accepted local proof: `slice-2-offline-recovery` passed 12 restore and seven backup cases, authored lint and dashboard typecheck. Recovery command `npm run restore:dashboard -- <backup-directory>`.

### 3. Recover launches across the history transition
Type: Behavior
Status: done

When the real launch writer moves a completed launch into permanent history
during capture, recover its outcome once from the captured active and
permanent stores. Preserve launch evidence without recreating live launch
attempts, reporting scripts, pending start records or native execution state.
Take the active document and monthly history under the writer's existing
lock.

Proof: Place an aged-out launch with an outcome and a current launch into a
temporary home. Exercise the real retention write at the capture boundary and
recover through the offline operation. The retained outcome reader sees the
aged-out launch once with no native files in the new home. The existing
launch-history age-out case continues to prove normal writer behavior.
Accepted local proof: `slice-3-launch-history-canonical` passed 44 cases, authored lint and dashboard typecheck, including lock contention, retained outcome, pending-state exclusion and private nested restore. `slice-3-formatted-test-split` rechecked the launch and archive verification cases after relocating linked-directory refusal alongside missing-page refusal.

### 4. Recover saved token usage across usage migrations
Type: Behavior
Status: done

When usage history is current or a supported legacy format, recover its measured
totals and known gaps. Bind current and referenced legacy files to the same
capture boundary while retaining the launch cut. When the usage writer
migrates and removes old pages, a verified backup can still be read by the
normal usage path.

Proof: Backend Vitest restores usage with an older, measured launch into a
home without native files and checks the saved total and gap. Repeat with a
legacy paged store as the real usage writer migrates it. The previous usage
format cases continue to prove compatibility.
Accepted local proof: `slice-4-usage-recovery-checked` passed 36 cases, lint and typecheck, including three formats, migration under both locks and missing-page refusal. `slice-4-refactor-proof.md` records the four rechecked format and migration cases.

### 5. Recover the remaining durable dashboard records
Type: Behavior
Status: done

The same backup restores saved preferences, notes and retained local review
and CI records. Extend the manifest inventory using existing owners for
story notes, terminal appearance, feedback maintenance, automatic start,
story review state, CI follow-up records and landed CI history. Limit the
inventory to durable records and omit credentials, cached answers, runtime
incident data, backup destination and in-flight handoffs. Preserve saved
historical evidence without replaying a launch or a pending native action.
Use one explicit inventory for capture and validation.

Proof: A backend filesystem round trip reads restored settings, a story note
and retained review and CI evidence through their own readers. Sentinels in
credential, cache, runtime and backup-policy files remain absent from the
archive and restored data.
Accepted local proof: `slice-5-durable-records` passed 56 cases, authored lint and dashboard typecheck, including saved records, refusal to spend an old CI receipt after restore and excluded files.

### 6. Keep the seven newest verified copies
Type: Behavior
Status: done

After an eighth verified backup is published, keep the seven newest in
this installation's set. An interrupted or failed backup cannot expire the
preceding verified copy. Ignore unrelated files and report any expiry failure
while retaining the new verified copy.

Proof: A backend destination test generates eight captures at distinct
times through the real backup operation. Verify the recoverable set and its
ordering, then attempt a failed capture and verify that the retained set and
unrelated data remain. Exercise a refused expiry separately from capture.
Accepted local proof: `slice-6-retention` passed 37 cases, authored lint and dashboard typecheck, including installation scope, both refusal paths, tied timestamps and earlier archive compatibility.

### 7. Back up now from System settings
Type: Behavior
Status: done

The developer can set the private destination, use **Back up now** and read
the latest verified capture's time, path and inventory. An unavailable
destination reports the failed attempt alongside the last verified backup
and lets the developer retry. Add the new controls at the existing System
settings boundary and use its local server authorization.

Proof: A mounted Vitest Chromium case observes configured, running, verified
and failed states via the typed settings source. A Playwright journey uses
the real loopback dashboard for destination selection and a backup, then
uses the offline restore command and reads the recovered projects, launch
outcome and measured usage. Run settings readers that assert shared
structure, labels, focus or whole answers.
Accepted local proof: 27 backend, 71 mounted Chromium and 37 loopback Chromium cases passed. Records `slice-7-backend-checked`, `slice-7-frontend-visible`, `slice-7-frontend-shared-settings`, `slice-7-e2e-configuration` and `slice-7-refactor-e2e` include lint and typecheck evidence.

### 8. Keep backups current while the dashboard runs
Type: Behavior
Status: done

With a destination configured, a due backup is taken while the server runs,
including when it starts after time away. Browser presence is unnecessary.
Manual and scheduled attempts join or serialize. Concurrent servers recheck
whether a backup is due under the shared lock so that a due interval produces
one verified result. Settings shows a later failure or successful recovery,
and shutdown releases the scheduling owner.

Proof: Backend Vitest drives the real mounted server lifecycle and two
processes sharing one temporary home, advancing only the scheduling clock.
Observe no capture before due, one capture after an intervening stop and
restart, the preserved copy and visible failure on destination loss, and
recovery after the destination returns. Repeat without configuration to keep
startup independent of backup. Use the same status source already exercised
by the settings journey.
Accepted local proof: `slice-8-backend-mounted`, `slice-8-frontend` and `slice-8-e2e` passed 16 backend, 59 mounted Chromium and the loopback restore case, including startup catch-up, concurrent servers, failure recovery and shutdown. `slice-8-refactor-backend` and `slice-8-refactor-frontend` rechecked the shared age rule and polling.

## Story obligations

### G1. Prove backup destination settings are excluded through their production writer
Reported: slice 5 — "The exclusion proof uses a backup policy sentinel before its production store exists."
Story clause: "Keep machine credentials, live runtime state, and backup destination configuration outside the archive."
Disposition: proved by slice 7: `e2e/configuration/system-settings-backup.spec.ts` reads the Settings-written policy, verifies its omission from inventory and archive, and observes its absence after offline recovery. Run `slice-7-refactor-e2e`.

## Plan review

The eight slices use one manifest and publication sequence. Capture and
restore each have their own failure boundary. Launch and usage extend the
same inventory through separate writer contracts. Manual and scheduled
triggers use the same operation and retention rule. The sequence keeps
partial coverage out of System settings. Slice-plan refinement was unnecessary
after checking these boundaries and proof owners. No slice-specific concern
remains from this preparation review.

## Execution complete

Product advice: no backlog change. The delivered backup and offline recovery preserve dashboard-owned records and leave published workflow authority with Git. The real browser journey covers the cross-boundary recovery while backend and mounted tests carry the format, failure, and scheduling cases.
