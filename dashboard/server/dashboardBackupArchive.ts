import { createHash } from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { parseFollowUpLedger } from "./ciFollowUpStore.ts";
import {
  readBackupFile,
  requirePrivateDirectory,
  verifyBackupLayout,
  writePrivateBackupFiles,
  writePrivateFile,
} from "./dashboardBackupFiles.ts";
import {
  isDashboardBackupFile,
  verifyUsageBackupInventory,
} from "./dashboardBackupInventory.ts";
import { ciFollowUpDocument } from "./durableDashboardDocuments.ts";

const manifestName = "manifest.json";
const backupEntry = z.strictObject({
  path: z.string().refine(isDashboardBackupFile),
  size: z.int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const backupManifest = z.strictObject({
  version: z.literal(1),
  installationId: z.uuid().optional(),
  capturedAt: z.iso.datetime(),
  entries: z.array(backupEntry),
});

export type DashboardBackupManifest = z.infer<typeof backupManifest>;

function describeEntry(
  file: string,
  bytes: Buffer,
): z.infer<typeof backupEntry> {
  return {
    path: file,
    size: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

export async function writeDashboardBackupArchive(
  directory: string,
  installationId: string,
  capturedAt: string,
  files: ReadonlyMap<string, Buffer>,
): Promise<void> {
  await requirePrivateDirectory(directory);
  const entries = Array.from(files, ([file, bytes]) =>
    describeEntry(file, bytes),
  );
  const manifest = backupManifest.parse({
    version: 1,
    installationId,
    capturedAt,
    entries,
  });
  await writePrivateBackupFiles(directory, files);
  await writePrivateFile(
    path.join(directory, manifestName),
    Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`),
  );
}

export async function verifyDashboardBackupArchive(directory: string): Promise<{
  manifest: DashboardBackupManifest;
  files: ReadonlyMap<string, Buffer>;
}> {
  await requirePrivateDirectory(directory);
  const rawManifest = await readBackupFile(
    path.join(directory, manifestName),
    true,
  );
  const manifest = backupManifest.parse(
    JSON.parse(rawManifest.toString("utf8")),
  );
  const expected = new Set([
    manifestName,
    ...manifest.entries.map((entry) => entry.path),
  ]);
  if (expected.size !== manifest.entries.length + 1)
    throw new Error(`Unexpected dashboard backup contents: ${directory}`);
  await verifyBackupLayout(directory, expected);

  const files = new Map<string, Buffer>();
  for (const entry of manifest.entries) {
    const bytes = await readBackupFile(path.join(directory, entry.path), true);
    const actual = describeEntry(entry.path, bytes);
    if (entry.size !== actual.size || entry.sha256 !== actual.sha256)
      throw new Error(
        `Dashboard backup verification failed for ${entry.path}.`,
      );
    files.set(entry.path, bytes);
  }
  verifyUsageBackupInventory(files);
  const followUps = files.get(ciFollowUpDocument);
  if (followUps !== undefined) {
    try {
      parseFollowUpLedger(followUps);
    } catch (cause) {
      throw new Error(
        "Dashboard backup contains an unreadable CI follow-up ledger.",
        { cause },
      );
    }
  }
  return { manifest, files };
}
