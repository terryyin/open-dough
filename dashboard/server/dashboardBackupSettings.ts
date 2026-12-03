import path from "node:path";
import {
  dashboardBackupSetting,
  type DashboardBackupSetting,
} from "../src/dashboardBackupSetting.ts";
import {
  createDashboardBackup,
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

// Due 24 hours after the latest verified backup, manual or scheduled.
export async function runDueDashboardBackup(now: () => Date): Promise<void> {
  // Without a destination the scheduler has no settings or locks to write.
  if (readDashboardBackupSettings().destination === null) return;
  await runBackup(now);
}

async function runBackup(now?: () => Date): Promise<DashboardBackupSetting> {
  const file = backupSettingsFile();
  return withMachineJsonLock(file, async () => {
    const current = readDashboardBackupSettings();
    const { destination, latest } = current;
    if (destination === null)
      throw new Error("Save a backup destination first.");
    if (
      now &&
      latest &&
      !current.problem &&
      path.dirname(latest.path) === destination &&
      now().getTime() - Date.parse(latest.capturedAt) < backupIntervalMs
    )
      return current;
    let next: DashboardBackupSetting;
    try {
      next = {
        destination,
        latest: await createDashboardBackup(destination, now && { now }),
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      next = { ...current, problem: `Backup failed. ${reason}` };
    }
    saveMachineSetting(backupSettingFile, next);
    return next;
  });
}
