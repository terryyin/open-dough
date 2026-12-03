import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  writePrivateBackupFiles,
  writePrivateFile,
} from "./dashboardBackupFiles.ts";

const manifestName = "manifest.json";

// Each entry names a file inside the archive, and so inside the data directory.
function isContainedPath(file: string): boolean {
  return (
    file !== "" &&
    !path.isAbsolute(file) &&
    path.posix.normalize(file) === file &&
    file !== ".." &&
    !file.startsWith("../")
  );
}

const backupEntry = z.object({
  path: z.string().refine(isContainedPath),
  size: z.int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
// Archives written with the retired `installationId` field still parse.
const backupManifest = z.object({
  version: z.literal(1),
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
  capturedAt: string,
  files: ReadonlyMap<string, Buffer>,
): Promise<void> {
  const entries = Array.from(files, ([file, bytes]) =>
    describeEntry(file, bytes),
  );
  const manifest = backupManifest.parse({ version: 1, capturedAt, entries });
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
  const manifest = backupManifest.parse(
    JSON.parse(await readFile(path.join(directory, manifestName), "utf8")),
  );
  const files = new Map<string, Buffer>();
  for (const entry of manifest.entries) {
    const bytes = await readFile(path.join(directory, entry.path));
    const actual = describeEntry(entry.path, bytes);
    if (entry.size !== actual.size || entry.sha256 !== actual.sha256)
      throw new Error(
        `Dashboard backup verification failed for ${entry.path}.`,
      );
    files.set(entry.path, bytes);
  }
  return { manifest, files };
}
