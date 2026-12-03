import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, realpath, rename, rm, stat } from "node:fs/promises";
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

type DashboardBackupOptions = {
  source?: string;
  now?: () => Date;
  requireExisting?: boolean;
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

async function existingBackupDestination(directory: string): Promise<string> {
  try {
    const resolved = await realpath(directory);
    if ((await stat(resolved)).isDirectory()) return resolved;
  } catch (error) {
    throw new Error(`Backup destination is unavailable: ${directory}`, {
      cause: error,
    });
  }
  throw new Error(`Backup destination is unavailable: ${directory}`);
}

async function backupLocations(
  destination: string,
  source: string,
  requireExisting: boolean,
) {
  if (!destination.trim()) throw new Error("Choose a backup destination.");
  const shown = localFolder(destination).path;
  requireOutsideSource(path.resolve(source), shown);
  const dataDirectory = await realpath(source);
  const directory = await (requireExisting
    ? existingBackupDestination(shown)
    : prospectiveDirectory(shown));
  requireOutsideSource(dataDirectory, directory);
  return { dataDirectory, directory };
}

export async function resolveDashboardBackupDestination(
  destination: string,
  source = machineDashboardDirectory(),
): Promise<string> {
  return (await backupLocations(destination, source, true)).directory;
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

export function createDashboardBackup(
  destination: string,
  options: DashboardBackupOptions = {},
): Promise<DashboardBackupResult> {
  return runDashboardBackup(destination, options);
}

export function isDashboardBackupCurrent(
  capturedAt: string,
  now: Date,
  intervalMs: number,
): boolean {
  return now.getTime() - Date.parse(capturedAt) < intervalMs;
}

export function keepDashboardBackupCurrent(
  destination: string,
  now: () => Date,
  intervalMs: number,
  signal: AbortSignal,
): Promise<DashboardBackupResult> {
  return runDashboardBackup(
    destination,
    { now, requireExisting: true },
    { intervalMs, signal },
  );
}

async function runDashboardBackup(
  destination: string,
  {
    source = machineDashboardDirectory(),
    now = () => new Date(),
    requireExisting = false,
  }: DashboardBackupOptions,
  schedule?: { intervalMs: number; signal: AbortSignal },
): Promise<DashboardBackupResult> {
  const { dataDirectory, directory } = await backupLocations(
    destination,
    source,
    requireExisting,
  );
  return withDashboardBackupInstallation(
    dataDirectory,
    async (installationId) => {
      if (schedule) {
        schedule.signal.throwIfAborted();
        const [latest] = await listPublishedDashboardBackups(
          directory,
          installationId,
        );
        schedule.signal.throwIfAborted();
        if (
          latest &&
          isDashboardBackupCurrent(
            latest.capturedAt,
            now(),
            schedule.intervalMs,
          )
        )
          return latest;
      }
      return captureAndPublishDashboardBackup(
        dataDirectory,
        directory,
        installationId,
        now,
        requireExisting,
      );
    },
  );
}

async function captureAndPublishDashboardBackup(
  dataDirectory: string,
  directory: string,
  installationId: string,
  now: () => Date,
  requireExisting: boolean,
): Promise<DashboardBackupResult> {
  const files = await captureIndependentDocuments(dataDirectory);
  for (const [file, bytes] of await captureDashboardHistory(dataDirectory))
    files.set(file, bytes);

  if (!requireExisting)
    await mkdir(directory, { recursive: true, mode: 0o700 });
  const backupDirectory = await existingBackupDestination(directory);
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
