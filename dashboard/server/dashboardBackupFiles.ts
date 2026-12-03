import { constants } from "node:fs";
import { lstat, mkdir, open, readdir } from "node:fs/promises";
import path from "node:path";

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

export async function readBackupFileIfPresent(
  file: string,
): Promise<Buffer | undefined> {
  try {
    return await readBackupFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

export async function requirePrivateDirectory(
  directory: string,
): Promise<void> {
  const stat = await lstat(directory);
  if (!stat.isDirectory() || stat.mode & 0o077)
    throw new Error(
      `The dashboard backup directory must be private: ${directory}`,
    );
}

export async function writePrivateFile(
  file: string,
  bytes: Buffer,
): Promise<void> {
  const handle = await open(file, "wx", 0o600);
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export async function syncDirectory(directory: string): Promise<void> {
  const handle = await open(directory, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

function parentDirectories(files: Iterable<string>): string[] {
  const directories = new Set<string>();
  for (const file of files) {
    const parts = file.split("/").slice(0, -1);
    let parent = "";
    for (const part of parts) {
      parent = path.join(parent, part);
      directories.add(parent);
    }
  }
  // Each parent sorts before its descendants.
  return [...directories].sort();
}

// The manifest allowlist determines the only paths that can be traversed.
export async function verifyBackupLayout(
  directory: string,
  files: ReadonlySet<string>,
): Promise<void> {
  const directories = parentDirectories(files);
  const expected = new Set([...files, ...directories]);
  const unexpected = () =>
    new Error(`Unexpected dashboard backup contents: ${directory}`);
  for (const parent of [".", ...directories]) {
    const folder = path.join(directory, parent);
    await requirePrivateDirectory(folder);
    for (const name of await readdir(folder)) {
      if (!expected.delete(path.join(parent, name))) throw unexpected();
    }
  }
  if (expected.size) throw unexpected();
}

export async function writePrivateBackupFiles(
  directory: string,
  files: ReadonlyMap<string, Buffer>,
): Promise<void> {
  const directories = parentDirectories(files.keys());
  for (const parent of directories)
    await mkdir(path.join(directory, parent), { mode: 0o700 });
  for (const [file, bytes] of files)
    await writePrivateFile(path.join(directory, file), bytes);
  for (const parent of directories.toReversed())
    await syncDirectory(path.join(directory, parent));
}
