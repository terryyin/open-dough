// Replacements of a machine JSON document (../../server/machineJsonStore.ts)
// as its writers leave them beside the file: the regular temporary an
// interrupted write abandons, and a legacy writer — a separate process holding
// the document's lock (../../server/machineJsonLock.ts) — that has written its
// temporary and renames it over the document only when the test lets it.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import { expect, onTestFinished } from "vitest";

export function temporaryBeside(file: string): string {
  return `${file}.${randomUUID()}.tmp`;
}

// The temporary a write interrupted before its rename leaves beside `file`.
export async function leaveInterruptedWrite(file: string): Promise<string> {
  const temporary = temporaryBeside(file);
  await writeFile(temporary, '{"partial":');
  return temporary;
}

const lockModule = new URL("../../server/machineJsonLock.ts", import.meta.url);

const legacyWriter = `import { once } from 'node:events';
import { rename, writeFile } from 'node:fs/promises';
import { acquireWriteLock, machineJsonLockPath, releaseWriteLock } from ${JSON.stringify(lockModule.href)};
const [file, temporary, next] = process.argv.slice(1);
const lock = machineJsonLockPath(file);
await acquireWriteLock(lock);
try {
  await writeFile(temporary, next);
  const resume = once(process, 'message');
  process.send('closed');
  await resume;
  await rename(temporary, file);
} finally {
  releaseWriteLock(lock);
}
process.disconnect();`;

// Answers once the legacy writer holds the lock with `next` closed in
// `temporary`; the returned publish renames it over `file` and releases.
export async function holdLegacyReplacement(
  file: string,
  temporary: string,
  next: string,
): Promise<() => Promise<void>> {
  const child = spawn(
    process.execPath,
    ["--input-type=module", "-e", legacyWriter, file, temporary, next],
    { stdio: ["ignore", "ignore", "inherit", "ipc"] },
  );
  const exited = once(child, "exit");
  onTestFinished(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await exited;
  });
  await Promise.race([
    once(child, "message"),
    exited.then(([code]) => {
      throw new Error(
        `Legacy writer exited before closing its temporary (${String(code)})`,
      );
    }),
  ]);
  return async () => {
    child.send("rename");
    expect(await exited).toEqual([0, null]);
  };
}

// A legacy writer replaces `file` with `next` and releases its lock, as one
// does after a reader deferred cleanup to it.
export async function publishThroughLegacyWriter(
  file: string,
  next: string,
): Promise<void> {
  const publish = await holdLegacyReplacement(
    file,
    temporaryBeside(file),
    next,
  );
  await publish();
}
