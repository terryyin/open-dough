import { lstat, readdir } from "node:fs/promises";
import path from "node:path";
import {
  readBackupFile,
  readBackupFileIfPresent,
} from "./dashboardBackupFiles.ts";
import { launchRecordsForBackup } from "./launchRecordDocument.ts";
import {
  isLaunchHistoryMonth,
  launchHistoryDirectoryName,
  launchRecordsDocumentName,
} from "./launchRecordPaths.ts";
import { withMachineJsonLock } from "./machineJsonLock.ts";
import {
  pageDirectory,
  referencedUsagePages,
  usageHistoryDocument,
} from "./usageHistoryStorage.ts";

async function requireHistoryDirectory(directory: string): Promise<void> {
  if (!(await lstat(directory)).isDirectory())
    throw new Error(`Unsafe dashboard history directory: ${directory}`);
}

async function captureLaunchHistory(
  source: string,
  files: Map<string, Buffer>,
): Promise<void> {
  const active = await readBackupFileIfPresent(
    path.join(source, launchRecordsDocumentName),
  );
  if (active !== undefined) {
    const records = launchRecordsForBackup(active);
    files.set(
      launchRecordsDocumentName,
      Buffer.from(`${JSON.stringify(records)}\n`),
    );
  }
  const history = path.join(source, launchHistoryDirectoryName);
  const months = (await readdir(history))
    .filter(isLaunchHistoryMonth)
    .toSorted();
  for (const month of months) {
    files.set(
      `${launchHistoryDirectoryName}/${month}`,
      await readBackupFile(path.join(history, month)),
    );
  }
}

async function captureUsageHistory(
  source: string,
  files: Map<string, Buffer>,
): Promise<void> {
  const usage = await readBackupFileIfPresent(
    path.join(source, usageHistoryDocument),
  );
  if (usage === undefined) return;
  files.set(usageHistoryDocument, usage);
  const pages = referencedUsagePages(usage);
  if (pages.size === 0) return;
  const directory = pageDirectory(usageHistoryDocument);
  await requireHistoryDirectory(path.join(source, directory));
  for (const page of pages) {
    const file = `${directory}/${page}`;
    files.set(file, await readBackupFile(path.join(source, file)));
  }
}

export function captureDashboardHistory(
  source: string,
): Promise<Map<string, Buffer>> {
  const activeFile = path.join(source, launchRecordsDocumentName);
  const usageFile = path.join(source, usageHistoryDocument);
  // The launch lock is always acquired first. Read both stores while both
  // writers are excluded, then release their locks before writing the archive.
  return withMachineJsonLock(activeFile, async () => {
    await requireHistoryDirectory(path.dirname(usageFile)).catch(
      (error: unknown) => {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      },
    );
    return withMachineJsonLock(usageFile, async () => {
      const files = new Map<string, Buffer>();
      await captureLaunchHistory(source, files);
      await captureUsageHistory(source, files);
      return files;
    });
  });
}
