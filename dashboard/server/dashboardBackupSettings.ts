import path from "node:path";
import {
  dashboardBackupSetting,
  type DashboardBackupSetting,
} from "../src/dashboardBackupSetting.ts";
import {
  createDashboardBackup,
  isDashboardBackupCurrent,
  keepDashboardBackupCurrent,
  resolveDashboardBackupDestination,
} from "./dashboardBackup.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { withMachineJsonLock } from "./machineJsonLock.ts";
import {
  readMachineSetting,
  saveMachineSetting,
} from "./machineSettingFile.ts";

const backupIntervalMs = 24 * 60 * 60 * 1000;

const backupSettingsFile = () => machineDashboardPath("backup-settings.json");

const backupSettingFile = {
  file: backupSettingsFile,
  schema: dashboardBackupSetting,
  absent: { destination: null },
  problem: Error,
  unreadable: "Backup settings could not be read.",
  unknown: "Backup settings are not recognized.",
  unsaved: "Backup settings could not be saved.",
  mode: 0o600,
};

export function readDashboardBackupSettings(): DashboardBackupSetting {
  return readMachineSetting(backupSettingFile);
}

export async function saveDashboardBackupDestination(
  value: string,
): Promise<DashboardBackupSetting> {
  const file = backupSettingsFile();
  return withMachineJsonLock(file, async () => {
    const destination = await resolveDashboardBackupDestination(value);
    const current = readDashboardBackupSettings();
    if (current.destination === destination) return current;
    const next = {
      destination,
      ...(current.latest && { latest: current.latest }),
    };
    saveMachineSetting(backupSettingFile, next);
    return next;
  });
}

// A destination change and each attempt settle under the same machine lock.
// Status reads can still answer from the last completed attempt.
export function runConfiguredDashboardBackup(): Promise<DashboardBackupSetting> {
  return runBackup();
}

export async function runDueDashboardBackup(
  now: () => Date,
  signal: AbortSignal,
): Promise<void> {
  // Without a destination the scheduler has no settings or locks to write.
  if (readDashboardBackupSettings().destination === null) return;
  await runBackup({ now, signal });
}

async function runBackup(schedule?: {
  now: () => Date;
  signal: AbortSignal;
}): Promise<DashboardBackupSetting> {
  const file = backupSettingsFile();
  return withMachineJsonLock(file, async () => {
    const current = readDashboardBackupSettings();
    const { destination } = current;
    if (destination === null) {
      if (schedule) return current;
      throw new Error("Save a backup destination first.");
    }
    if (
      schedule &&
      current.latest &&
      !current.problem &&
      path.dirname(current.latest.path) === destination &&
      isDashboardBackupCurrent(
        current.latest.capturedAt,
        schedule.now(),
        backupIntervalMs,
      )
    )
      return current;
    let next: DashboardBackupSetting;
    try {
      const { retentionProblem, ...latest } = schedule
        ? await keepDashboardBackupCurrent(
            destination,
            schedule.now,
            backupIntervalMs,
            schedule.signal,
          )
        : await createDashboardBackup(destination, { requireExisting: true });
      if (schedule && latest.path === current.latest?.path) return current;
      next = {
        destination,
        latest,
        ...(retentionProblem && { problem: retentionProblem }),
      };
    } catch (error) {
      if (schedule?.signal.aborted) return current;
      const reason = error instanceof Error ? error.message : String(error);
      next = { ...current, problem: `Backup failed. ${reason}` };
    }
    saveMachineSetting(backupSettingFile, next);
    return next;
  });
}
