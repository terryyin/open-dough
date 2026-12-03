import { mkdir, open, readFile } from "node:fs/promises";
import path from "node:path";

export async function readBackupFileIfPresent(
  file: string,
): Promise<Buffer | undefined> {
  try {
    return await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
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
