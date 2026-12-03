import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { lstat, open, readdir } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { projectConfigurationDocumentName } from "./configuredProjectDocument.ts";

export const backupProjectDocuments = [
  projectConfigurationDocumentName("development"),
  projectConfigurationDocumentName("production"),
];

const manifestName = "manifest.json";
const backupEntry = z.strictObject({
  path: z.string().refine((file) => backupProjectDocuments.includes(file)),
  size: z.int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const backupManifest = z.strictObject({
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

export async function readBackupFile(
  file: string,
  ownerOnly = false,
): Promise<Buffer> {
  const handle = await open(
    file,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.nlink !== 1 || (ownerOnly && stat.mode & 0o077))
      throw new Error(`Unsafe dashboard backup file: ${file}`);
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

async function requirePrivateDirectory(directory: string): Promise<void> {
  const stat = await lstat(directory);
  if (!stat.isDirectory() || stat.mode & 0o077)
    throw new Error(
      `The dashboard backup directory must be private: ${directory}`,
    );
}

async function writePrivateFile(file: string, bytes: Buffer): Promise<void> {
  const handle = await open(file, "wx", 0o600);
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export async function writeDashboardBackupArchive(
  directory: string,
  capturedAt: string,
  files: ReadonlyMap<string, Buffer>,
): Promise<void> {
  await requirePrivateDirectory(directory);
  const entries = [];
  for (const [file, bytes] of files) {
    await writePrivateFile(path.join(directory, file), bytes);
    entries.push(describeEntry(file, bytes));
  }
  const manifest: DashboardBackupManifest = { version: 1, capturedAt, entries };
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
  const observed = await readdir(directory);
  if (
    expected.size !== manifest.entries.length + 1 ||
    observed.length !== expected.size ||
    observed.some((file) => !expected.has(file))
  )
    throw new Error(`Unexpected dashboard backup contents: ${directory}`);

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
  return { manifest, files };
}
