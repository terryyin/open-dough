import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, realpath, rename, rm } from "node:fs/promises";
import path from "node:path";
import {
  verifyDashboardBackupArchive,
  writeDashboardBackupArchive,
  type DashboardBackupManifest,
} from "./dashboardBackupArchive.ts";
import {
  readBackupFileIfPresent,
  syncDirectory,
} from "./dashboardBackupFiles.ts";
import { withDashboardBackupInstallation } from "./dashboardBackupInstallation.ts";
import { backupIndependentDocuments } from "./dashboardBackupInventory.ts";
import {
  backupSummary,
  expireOlderDashboardBackups,
  listPublishedDashboardBackups,
  type VerifiedDashboardBackup,
} from "./dashboardBackupRetention.ts";
import { captureDashboardHistory } from "./dashboardHistoryBackup.ts";
import { localFolder } from "./localFolder.ts";
import { machineDashboardDirectory } from "./machineHome.ts";

export type { VerifiedDashboardBackup } from "./dashboardBackupRetention.ts";

type DashboardBackupResult = VerifiedDashboardBackup & {
  retentionProblem?: string;
};

async function prospectiveDirectory(directory: string): Promise<string> {
  try {
    return await realpath(directory);
  } catch (error) {
    const parent = path.dirname(directory);
    if (
      (error as NodeJS.ErrnoException).code !== "ENOENT" ||
      parent === directory
    )
      throw error;
    return path.join(
      await prospectiveDirectory(parent),
      path.basename(directory),
    );
  }
}

function requireOutsideSource(source: string, destination: string): void {
  const relative = path.relative(source, destination);
  const outside =
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative);
  if (!outside)
    throw new Error(
      "Choose a backup destination outside the dashboard data directory.",
    );
}

async function captureIndependentDocuments(
  source: string,
): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  // Each owner replaces its document atomically.
  for (const file of backupIndependentDocuments) {
    const bytes = await readBackupFileIfPresent(path.join(source, file));
    if (bytes !== undefined) files.set(file, bytes);
  }
  return files;
}

export async function createDashboardBackup(
  destination: string,
  {
    source = machineDashboardDirectory(),
    now = () => new Date(),
  }: { source?: string; now?: () => Date } = {},
): Promise<DashboardBackupResult> {
  if (!destination.trim()) throw new Error("Choose a backup destination.");
  const directory = localFolder(destination).path;
  requireOutsideSource(path.resolve(source), directory);
  const dataDirectory = await realpath(source);
  requireOutsideSource(dataDirectory, await prospectiveDirectory(directory));
  return withDashboardBackupInstallation(dataDirectory, (installationId) =>
    captureAndPublishDashboardBackup(
      dataDirectory,
      directory,
      installationId,
      now,
    ),
  );
}

async function captureAndPublishDashboardBackup(
  dataDirectory: string,
  directory: string,
  installationId: string,
  now: () => Date,
): Promise<DashboardBackupResult> {
  const files = await captureIndependentDocuments(dataDirectory);
  for (const [file, bytes] of await captureDashboardHistory(dataDirectory))
    files.set(file, bytes);

  await mkdir(directory, { recursive: true, mode: 0o700 });
  const backupDirectory = await realpath(directory);
  requireOutsideSource(dataDirectory, backupDirectory);
  const stage = await mkdtemp(path.join(backupDirectory, ".unfinished-"));
  let archive: string;
  let manifest: DashboardBackupManifest;
  try {
    const capturedAt = now().toISOString();
    const name = `dashboard-backup-${capturedAt.replaceAll(":", "-")}-${randomUUID()}`;
    archive = path.join(backupDirectory, name);
    await writeDashboardBackupArchive(stage, installationId, capturedAt, files);
    ({ manifest } = await verifyDashboardBackupArchive(stage));
    await syncDirectory(stage);
    await rename(stage, archive);
  } catch (error) {
    // An interrupted stage is invisible to listing. Preserve the original error.
    await rm(stage, { force: true, recursive: true }).catch(() => undefined);
    throw error;
  }
  await syncDirectory(backupDirectory);
  const backup = backupSummary(archive, manifest);
  try {
    await expireOlderDashboardBackups(backupDirectory, installationId, archive);
  } catch (error) {
    return {
      ...backup,
      retentionProblem: `Could not expire older dashboard backups. ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  return backup;
}

export async function listVerifiedDashboardBackups(
  destination: string,
): Promise<VerifiedDashboardBackup[]> {
  const directory = await realpath(localFolder(destination).path);
  return listPublishedDashboardBackups(directory);
}
