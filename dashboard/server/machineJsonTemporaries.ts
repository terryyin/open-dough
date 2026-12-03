import { randomUUID } from "node:crypto";
import { lstat, readdir, unlink } from "node:fs/promises";
import path from "node:path";

const temporarySuffix =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}\.tmp$/;

export function machineJsonTemporaryPath(file: string): string {
  return `${file}.${randomUUID()}.tmp`;
}

export function reportMachineJsonCleanupFailure(
  file: string,
  error: unknown,
): void {
  if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
  console.warn(
    `Could not clean up interrupted machine JSON replacements at ${file}: ${String(error)}`,
  );
}

// The caller holds this document's writer lock, so no writer can still rename
// a matching temporary into place.
export async function removeMachineJsonTemporaries(
  file: string,
): Promise<void> {
  const directory = path.dirname(file);
  const prefix = `${path.basename(file)}.`;
  const names = await readdir(directory).catch((error: unknown) => {
    reportMachineJsonCleanupFailure(directory, error);
    return [];
  });
  for (const name of names) {
    if (
      !name.startsWith(prefix) ||
      !temporarySuffix.test(name.slice(prefix.length))
    )
      continue;
    const candidate = path.join(directory, name);
    try {
      if ((await lstat(candidate)).isFile()) await unlink(candidate);
    } catch (error) {
      reportMachineJsonCleanupFailure(candidate, error);
    }
  }
}
