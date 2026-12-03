import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import {
  verifyDashboardBackupArchive,
  type DashboardBackupManifest,
} from "./dashboardBackupArchive.ts";
import { syncDirectory } from "./dashboardBackupFiles.ts";

export type VerifiedDashboardBackup = {
  path: string;
  capturedAt: string;
  contents: readonly string[];
  verified: true;
};

const publishedName = /^dashboard-backup-[0-9TZ.-]+-[a-f0-9-]{36}$/;
const retainedCopies = 7;

export function backupSummary(
  archive: string,
  { capturedAt, entries }: DashboardBackupManifest,
): VerifiedDashboardBackup {
  return {
    path: archive,
    capturedAt,
    contents: entries.map((entry) => entry.path),
    verified: true,
  };
}

export async function listPublishedDashboardBackups(
  directory: string,
): Promise<VerifiedDashboardBackup[]> {
  const backups: VerifiedDashboardBackup[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || !publishedName.test(entry.name)) continue;
    const archive = path.join(directory, entry.name);
    try {
      const { manifest } = await verifyDashboardBackupArchive(archive);
      backups.push(backupSummary(archive, manifest));
    } catch {
      // A damaged archive is never selectable. Other verified copies still are.
    }
  }
  return backups.sort(
    (a, b) =>
      Date.parse(b.capturedAt) - Date.parse(a.capturedAt) ||
      b.path.localeCompare(a.path),
  );
}

export async function expireOlderDashboardBackups(
  directory: string,
): Promise<void> {
  const expired = (await listPublishedDashboardBackups(directory)).slice(
    retainedCopies,
  );
  for (const backup of expired) await rm(backup.path, { recursive: true });
  if (expired.length) await syncDirectory(directory);
}
