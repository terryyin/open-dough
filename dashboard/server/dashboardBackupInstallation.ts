import { randomUUID } from "node:crypto";
import { rename, rm } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  readBackupFile,
  syncDirectory,
  writePrivateFile,
} from "./dashboardBackupFiles.ts";
import { withMachineJsonLock } from "./machineJsonLock.ts";

async function backupInstallationId(file: string): Promise<string> {
  try {
    const saved = await readBackupFile(file, true);
    return z.uuid().parse(saved.toString("utf8").trim());
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  const installationId = randomUUID();
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writePrivateFile(temporary, Buffer.from(`${installationId}\n`));
    await rename(temporary, file);
    await syncDirectory(path.dirname(file));
  } finally {
    await rm(temporary, { force: true });
  }
  return installationId;
}

export function withDashboardBackupInstallation<T>(
  source: string,
  operation: (installationId: string) => Promise<T>,
): Promise<T> {
  const identityFile = path.join(source, "backup-installation-id");
  return withMachineJsonLock(identityFile, async () => {
    return operation(await backupInstallationId(identityFile));
  });
}
