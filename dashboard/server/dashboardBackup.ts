import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rename,
  rm,
} from "node:fs/promises";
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
import { backupIndependentDocuments } from "./dashboardBackupInventory.ts";
import { captureDashboardHistory } from "./dashboardHistoryBackup.ts";
import { localFolder } from "./localFolder.ts";
import { machineDashboardDirectory } from "./machineHome.ts";

export type VerifiedDashboardBackup = {
  path: string;
  capturedAt: string;
  contents: readonly string[];
  verified: true;
};

const publishedName = /^dashboard-backup-[0-9TZ.-]+-[a-f0-9-]{36}$/;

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

function backupSummary(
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

export async function createDashboardBackup(
  destination: string,
  {
    source = machineDashboardDirectory(),
    now = () => new Date(),
  }: { source?: string; now?: () => Date } = {},
): Promise<VerifiedDashboardBackup> {
  if (!destination.trim()) throw new Error("Choose a backup destination.");
  const directory = localFolder(destination).path;
  requireOutsideSource(path.resolve(source), directory);
  const dataDirectory = await realpath(source);
  requireOutsideSource(dataDirectory, await prospectiveDirectory(directory));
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
    await writeDashboardBackupArchive(stage, capturedAt, files);
    ({ manifest } = await verifyDashboardBackupArchive(stage));
    await syncDirectory(stage);
    await rename(stage, archive);
  } catch (error) {
    // An interrupted stage is invisible to listing. Preserve the original error.
    await rm(stage, { force: true, recursive: true }).catch(() => undefined);
    throw error;
  }
  await syncDirectory(backupDirectory);
  return backupSummary(archive, manifest);
}

export async function listVerifiedDashboardBackups(
  destination: string,
): Promise<VerifiedDashboardBackup[]> {
  const directory = await realpath(localFolder(destination).path);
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
