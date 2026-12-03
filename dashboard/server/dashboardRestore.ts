import { lstat, mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import path from "node:path";
import { followUpsForRecovery } from "./ciFollowUpStore.ts";
import { verifyDashboardBackupArchive } from "./dashboardBackupArchive.ts";
import {
  syncDirectory,
  writePrivateBackupFiles,
} from "./dashboardBackupFiles.ts";
import { ciFollowUpDocument } from "./durableDashboardDocuments.ts";
import { localFolder } from "./localFolder.ts";
import { machineDashboardDirectory } from "./machineHome.ts";

async function requireAbsentDashboardDirectory(
  directory: string,
): Promise<void> {
  try {
    await lstat(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  throw new Error(
    `Dashboard data already exists at ${directory}. Stop all dashboard processes, move that directory aside, then retry the restore.`,
  );
}

// Run with dashboard writers stopped. The verified bytes stay outside the
// live directory until the staged directory is ready to publish.
export async function restoreDashboardBackup(archive: string): Promise<string> {
  const target = machineDashboardDirectory();
  await requireAbsentDashboardDirectory(target);
  const { files } = await verifyDashboardBackupArchive(
    localFolder(archive).path,
  );
  const recoveredFiles = new Map(files);
  const followUps = files.get(ciFollowUpDocument);
  if (followUps !== undefined)
    recoveredFiles.set(ciFollowUpDocument, followUpsForRecovery(followUps));

  const parent = path.dirname(target);
  await mkdir(parent, { recursive: true, mode: 0o700 });
  const stage = await mkdtemp(path.join(parent, ".dashboard-restore-"));
  try {
    await writePrivateBackupFiles(stage, recoveredFiles);
    await syncDirectory(stage);
    await requireAbsentDashboardDirectory(target);
    await rename(stage, target);
  } catch (error) {
    // A stage left after failure remains separate from the live directory.
    await rm(stage, { recursive: true, force: true }).catch(() => undefined);
    throw error;
  }

  try {
    await syncDirectory(parent);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Dashboard data was installed at ${target}, but syncing its parent directory failed. ${reason}`,
      { cause: error },
    );
  }
  return target;
}
