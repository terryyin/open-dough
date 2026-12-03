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

async function launchHistoryMonths(directory: string): Promise<string[]> {
  try {
    if (!(await lstat(directory)).isDirectory())
      throw new Error(`Unsafe launch history directory: ${directory}`);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return (await readdir(directory)).filter(isLaunchHistoryMonth).toSorted();
}

export function captureLaunchBackup(
  source: string,
): Promise<Map<string, Buffer>> {
  const activeFile = path.join(source, launchRecordsDocumentName);
  return withMachineJsonLock(activeFile, async () => {
    const files = new Map<string, Buffer>();
    const active = await readBackupFileIfPresent(activeFile);
    if (active !== undefined) {
      const records = launchRecordsForBackup(active);
      files.set(
        launchRecordsDocumentName,
        Buffer.from(`${JSON.stringify(records)}\n`),
      );
    }
    const history = path.join(source, launchHistoryDirectoryName);
    for (const month of await launchHistoryMonths(history)) {
      files.set(
        `${launchHistoryDirectoryName}/${month}`,
        await readBackupFile(path.join(history, month)),
      );
    }
    return files;
  });
}
