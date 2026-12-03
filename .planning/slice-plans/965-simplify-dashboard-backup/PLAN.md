# Simplify dashboard backup and its backend tests

**Identity:** SEED-461#ad-hoc-work
**Source:** [Story](../../seeds/SEED-461-ad-hoc-work.md#ad-hoc-work)

## Correction input

Terry, 3 Dec 2026, reviewing the delivered SEED-361 backup and restore
(`c4448f84f`..`bd2d335ac`, closed by `9fd7b53c8`): the change is too large,
the backup should be simpler, speculative behavior should go, the backend
suite has more than 40 overlapping cases, and any case slower than about
200 ms is unacceptable.

Baseline observed in the main checkout at `3036955e1`, load average about 6:
43 backend cases in nine files. Only three ran under 100 ms. Most took
250–500 ms. Retention took 905 ms. The schedule spec took 5.6 s: one case
took 3.2 s and two took more than 1 s. The cost comes from three sources:

- Each restore case spawns `scripts/restore-dashboard.mjs` (or `npm run`) as a
  child Node process with TypeScript transformation.
- The schedule spec forks real dashboard servers through
  `backend-tests/support/dashboardBackupClockProcess.ts`.
- Each case repeats a full backup, sometimes with eight archives that are all
  verified again on every listing.

### Speculative behavior to remove

None of these is a SEED-361 promise:

1. A per-installation identity (`dashboardBackupInstallation.ts`, the
   `backup-installation-id` file and its lock, the manifest `installationId`)
   and installation-scoped retention, plus compatibility for version 1
   archives that lack an owner.
2. A second due check that lists the destination to adopt a copy whose status
   write was missed (`keepDashboardBackupCurrent`), its schedule signal
   plumbing, and the no-op detection for an adopted copy.
3. Defensive archive hardening beyond checksum verification: hard-link and
   symbolic-link refusal, `O_NOFOLLOW`/`O_NONBLOCK`, permission checks on
   read, exact layout and unexpected-file refusal, duplicate-entry refusal,
   the missing-usage-page cross-check, linked history directory refusal, and
   the CI ledger parse during verification.
4. Prospective-destination resolution through missing parents and aliases.
   A destination must be an existing directory outside the data directory
   (the `requireExisting` split and `prospectiveDirectory` go).
5. Retention extras: refusing expiry when the successor is unavailable, tie
   handling as a separate rule, and reporting an expiry failure
   (`retentionProblem`).
6. Test-only seams in production: the backup clock passed through
   `localBoundaries()` and the `waitForNext` parameter on `repeatUntilStopped`.
7. The restore's second occupancy check and its special message for a failed
   parent-directory sync.

### Preserved promises

- Capture reads the launch store, monthly launch history and usage history
  (current and the paged legacy manifest with only its referenced pages)
  while holding each writer's lock. The launch lock is acquired first.
- Pending creation records and operational files stay out of the archive.
  Credentials, cached answers, backup settings and runtime files stay out
  too. A restored unspent CI receipt cannot start a repeat
  (`followUpsForRecovery`).
- The archive is staged privately (0700/0600) at the destination, verified
  through the manifest checksums, then published by rename. A failed attempt
  leaves the previous verified copy listed and no stage behind.
- A destination inside the dashboard data directory is refused.
- **Back up now** and the daily scheduled check share one action under the
  backup settings lock. The scheduled check is due 24 h after the latest
  verified backup, manual or scheduled. A failure shows alongside the latest
  verified copy and retries on the next check. Without a destination, the
  scheduler writes nothing.
- The seven newest verified archives remain after each successful backup.
- Offline restore verifies the archive, refuses an occupied target and any
  manifest entry outside the data directory, then installs privately via a
  sibling stage and rename.
- Archives written before this correction remain readable. Parse the manifest
  with a non-strict object so the retired `installationId` field is ignored.

## Goal and scope

Keep the SEED-361 product promises with less production code and a backend
suite of about 13 non-overlapping cases, each taking about 200 ms or less.
The System settings UI, its mounted spec and the loopback
`e2e/configuration/system-settings-backup.spec.ts` journey remain the
browser and offline-command proof. Change them only where a removed server
behavior forces it.

## Outside-in proof

- Backend Vitest runs in process: call `restoreDashboardBackup` with a
  stubbed `HOME` instead of spawning the command, and call
  `runDueDashboardBackup` with a supplied `now` instead of forking servers.
  The loopback e2e journey alone exercises the restore command.
- Per-case timing comes from
  `npx vitest run --config dashboard/backend.vitest.config.mts <files> --reporter=verbose`
  under ordinary local load. Compare relative to the baseline above, and
  record the load average.
- Follow the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
  Before a delegated focused runner, use `npm run --silent lint -- --authored &&`.
  Run long local macOS checks from an awake machine on AC power under
  `caffeinate -s -i`.

## Ordered slices

### 1. Back up and restore without speculative ownership and hardening
Type: Behavior
Status: done

Remove items 1, 3, 4, 5 and 7 from production code. Simplify the
manifest (`version` 1, `capturedAt`, `entries`, non-strict). Make
verification check only that each entry path is a safe relative path and that
its size and sha256 match. Retention sorts the verified listing newest first
and removes all but the seven newest. Delete `dashboardBackupInstallation.ts`
and any inventory or file helper that becomes unused.

Replace `dashboardBackup.spec.ts`, `dashboardBackupRetention.spec.ts`,
`dashboardArchiveVerification.spec.ts`, `dashboardDurableBackup.spec.ts`,
`dashboardLaunchBackup.spec.ts`, `dashboardRestore.spec.ts` and
`dashboardUsageBackup.spec.ts` with in-process cases that do not overlap,
about nine in total:

- A round trip restores, through production readers into a clean home:
  both project lists, a launch outcome moved to monthly history, current
  usage tokens with a gap, a story note, and a saved preference. The archive
  lists its contents. Excluded files and a pending creation record are
  absent. Restored directories and files have owner-only modes.
- A paged legacy usage store restores from only its referenced pages.
- Capture waits for the launch writer's lock and recovers the aged launch
  once. Keep the existing lock-contention observation, without the child
  process.
- A restored unspent CI receipt cannot start a repeat.
- A refused publication leaves the previous verified backup listed alone.
- An eighth backup leaves the seven newest.
- Restore refuses an occupied target and leaves it untouched.
- Restore refuses a corrupted archive and an entry outside the data
  directory, then installs nothing.
- A destination inside the data directory is refused.

Proof: the replaced backend files pass with every case at about 200 ms or
less. Authored lint and dashboard typecheck pass.
Accepted local proof: `s1-backend-3` and `refactor-pass-focused-proof` passed
10 backup and restore cases plus the settings spec, at load average 4–5, with
the slowest at 199 ms. `s1-typecheck-1` and `refactor-pass-typecheck` passed.
Gap: the usage writer's lock wait is no longer observed. The capture still
takes the launch and usage locks in the same order.

### 2. Run the daily backup check in process
Type: Behavior
Status: done

Remove items 2 and 6. `runDueDashboardBackup(now)` checks the saved latest
verified backup under the settings lock and runs the shared backup when due.
`dashboardBackupBoundary()` uses the real clock and takes no parameter.
`localBoundaries()` and `repeatUntilStopped` return to their previous
signatures. Delete `backend-tests/support/dashboardBackupClockProcess.ts`.

Replace `configuration/dashboard-backup-schedule.spec.ts` and
`configuration/dashboard-backup-settings.spec.ts` with about four cases:

- The settings endpoints refuse an off-origin change and a destination
  inside the data directory. Keep the existing fast case.
- Without a destination, the due check writes no backup state. A manual
  backup postpones the next scheduled one by a day, and then one due check
  publishes the next copy.
- Two concurrent due checks publish one backup.
- A due backup to an unavailable destination keeps the latest copy and shows
  the problem. The next check after the destination returns clears it.

Proof: the replaced files pass with every case at about 200 ms or less.
The mounted settings spec and the loopback backup journey still pass.
Authored lint and dashboard typecheck pass.
Accepted local proof: `s2-backend-1` and `s2-refactor-focused` passed all 14
backup backend cases, with the slowest at 187 ms (load average 6–12). The
four schedule and settings cases ran from 20 to 194 ms, down from 5.6 s.
`s2-typecheck-1`, `s2-refactor-typecheck`, `s2-boundaries-1` (5 boundary
specs), `s2-frontend-1` (mounted settings) and `s2-e2e-1` (the loopback
backup and offline restore journey) passed.

## Current decisions

- Archives created before this correction remain listable and restorable.
  The manifest parser ignores their `installationId`.
- Retention covers every verified archive at the destination, whichever
  installation wrote it.

## Execution complete

Product advice: no backlog change. The backup keeps SEED-361's promises with
457 fewer server lines and 18 backend cases instead of 43, each under 200 ms.
The loopback journey still proves Settings, backup and offline restore.
