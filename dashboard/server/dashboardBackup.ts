import { randomUUID } from "node:crypto";
import { mkdtemp, realpath, rename, rm, stat } from "node:fs/promises";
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
import {
  backupSummary,
  expireOlderDashboardBackups,
  listPublishedDashboardBackups,
  type VerifiedDashboardBackup,
} from "./dashboardBackupRetention.ts";
import { captureDashboardHistory } from "./dashboardHistoryBackup.ts";
import { projectConfigurationDocumentName } from "./configuredProjectDocument.ts";
import {
  automaticStartDocument,
  automaticStartMessagesDocument,
  ciFollowUpDocument,
  feedbackMaintenanceDocument,
  landedCiHistoryDocument,
  storyNotesDocument,
  storyReviewStatesDocument,
  terminalThemeDocument,
} from "./durableDashboardDocuments.ts";
import { localFolder } from "./localFolder.ts";
import { machineDashboardDirectory } from "./machineHome.ts";

export type { VerifiedDashboardBackup } from "./dashboardBackupRetention.ts";

// Each owner replaces its document atomically, so each is read without a lock.
const independentDocuments: readonly string[] = [
  projectConfigurationDocumentName("development"),
  projectConfigurationDocumentName("production"),
  automaticStartDocument,
  automaticStartMessagesDocument,
  ciFollowUpDocument,
  feedbackMaintenanceDocument,
  landedCiHistoryDocument,
  storyNotesDocument,
  storyReviewStatesDocument,
  terminalThemeDocument,
];

type DashboardBackupOptions = {
  source?: string;
  now?: () => Date;
};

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

async function backupLocations(destination: string, source: string) {
  if (!destination.trim()) throw new Error("Choose a backup destination.");
  const dataDirectory = await realpath(source);
  const directory = await existingBackupDestination(
    localFolder(destination).path,
  );
  const relative = path.relative(dataDirectory, directory);
  const outside =
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative);
  if (!outside)
    throw new Error(
      "Choose a backup destination outside the dashboard data directory.",
    );
  return { dataDirectory, directory };
}

export async function resolveDashboardBackupDestination(
  destination: string,
  source = machineDashboardDirectory(),
): Promise<string> {
  return (await backupLocations(destination, source)).directory;
}

async function captureDashboardData(
  source: string,
): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  for (const file of independentDocuments) {
    const bytes = await readBackupFileIfPresent(path.join(source, file));
    if (bytes !== undefined) files.set(file, bytes);
  }
  for (const [file, bytes] of await captureDashboardHistory(source))
    files.set(file, bytes);
  return files;
}

export function isDashboardBackupCurrent(
  capturedAt: string,
  now: Date,
  intervalMs: number,
): boolean {
  return now.getTime() - Date.parse(capturedAt) < intervalMs;
}

export async function keepDashboardBackupCurrent(
  destination: string,
  now: () => Date,
  intervalMs: number,
  signal: AbortSignal,
): Promise<VerifiedDashboardBackup> {
  const { directory } = await backupLocations(
    destination,
    machineDashboardDirectory(),
  );
  signal.throwIfAborted();
  const [latest] = await listPublishedDashboardBackups(directory);
  signal.throwIfAborted();
  if (latest && isDashboardBackupCurrent(latest.capturedAt, now(), intervalMs))
    return latest;
  return createDashboardBackup(destination, { now });
}

export async function createDashboardBackup(
  destination: string,
  {
    source = machineDashboardDirectory(),
    now = () => new Date(),
  }: DashboardBackupOptions = {},
): Promise<VerifiedDashboardBackup> {
  const { dataDirectory, directory } = await backupLocations(
    destination,
    source,
  );
  const files = await captureDashboardData(dataDirectory);
  const stage = await mkdtemp(path.join(directory, ".unfinished-"));
  let archive: string;
  let manifest: DashboardBackupManifest;
  try {
    const capturedAt = now().toISOString();
    const name = `dashboard-backup-${capturedAt.replaceAll(":", "-")}-${randomUUID()}`;
    archive = path.join(directory, name);
    await writeDashboardBackupArchive(stage, capturedAt, files);
    ({ manifest } = await verifyDashboardBackupArchive(stage));
    await syncDirectory(stage);
    await rename(stage, archive);
  } catch (error) {
    // An interrupted stage is invisible to listing. Preserve the original error.
    await rm(stage, { force: true, recursive: true }).catch(() => undefined);
    throw error;
  }
  await syncDirectory(directory);
  await expireOlderDashboardBackups(directory);
  return backupSummary(archive, manifest);
}

export async function listVerifiedDashboardBackups(
  destination: string,
): Promise<VerifiedDashboardBackup[]> {
  const directory = await realpath(localFolder(destination).path);
  return listPublishedDashboardBackups(directory);
}
