// The directory lock beside a machine JSON document (`./machineJsonStore.ts`)
// that serializes each read-modify-write across dashboard processes. The lock
// records its owner's pid; a waiter whose deadline has not passed removes a
// lock whose owner process is gone (SIGKILL or an unhandled SIGTERM leaves
// the directory behind). A process that exits (a dashboard server exits once
// its close settles, whatever write it is in) removes every lock it holds,
// including one whose owner record it had not written yet. A lock with no
// owner record, or a live owner, is left until that owner releases it or a
// human removes it after confirming no writer holds it. Every removal first
// renames the lock aside, so a process ended mid-removal (a test runner's
// SIGTERM) leaves the whole lock or none of it, never an ownerless one. Lock
// waits are bounded.

import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const lockOwnerFile = "owner";

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function lockOwnerPid(lock: string): Promise<number | undefined> {
  try {
    const pid = Number(
      (await readFile(path.join(lock, lockOwnerFile), "utf8")).trim(),
    );
    return Number.isInteger(pid) && pid > 0 ? pid : undefined;
  } catch {
    return undefined;
  }
}

// Frees the lock path in one step, then deletes the renamed copy.
function removeLock(lock: string): void {
  const aside = `${lock}.${randomUUID()}.removed`;
  try {
    renameSync(lock, aside);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  rmSync(aside, { recursive: true, force: true });
}

// Removes a lock only when its recorded owner is gone. A lock with no owner
// record stays: a human or test may be holding it without a pid file.
async function releaseAbandonedLock(lock: string): Promise<boolean> {
  const owner = await lockOwnerPid(lock);
  if (owner === undefined || processAlive(owner)) return false;
  try {
    // Removing a dead owner's file cannot leave an unowned directory at exit.
    removeLock(lock);
    return true;
  } catch {
    return false;
  }
}

// The locks this process took and has not released, removed if it exits
// while holding them.
const heldLocks = new Set<string>();
process.on("exit", () => {
  for (const held of heldLocks) removeLock(held);
});

export function releaseWriteLock(lock: string): void {
  // Removal and dropping ownership cannot yield to a normal process exit.
  removeLock(lock);
  heldLocks.delete(lock);
}

function takeWriteLock(lock: string): NodeJS.ErrnoException | undefined {
  try {
    // Creation and registration cannot yield to a normal process exit.
    mkdirSync(lock);
  } catch (error) {
    const failure = error as NodeJS.ErrnoException;
    if (failure.code !== "EEXIST") throw error;
    return failure;
  }
  heldLocks.add(lock);
  // No owner-file write may still be in flight when exit cleanup removes it.
  try {
    writeFileSync(path.join(lock, lockOwnerFile), `${process.pid}\n`);
  } catch (error) {
    releaseWriteLock(lock);
    throw error;
  }
  return undefined;
}

// Attempts the writer lock once and leaves an existing lock in place.
export function tryAcquireWriteLock(lock: string): boolean {
  return takeWriteLock(lock) === undefined;
}

// Attempts the writer lock once, taking over one whose owner process is gone.
export async function takeFreeWriteLock(lock: string): Promise<boolean> {
  return (
    tryAcquireWriteLock(lock) ||
    ((await releaseAbandonedLock(lock)) && tryAcquireWriteLock(lock))
  );
}

export async function acquireWriteLock(lock: string): Promise<void> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    const busy = takeWriteLock(lock);
    if (busy === undefined) return;
    if (await releaseAbandonedLock(lock)) continue;
    if (Date.now() >= deadline) {
      throw new Error(
        `The session store is locked: ${lock}. Nothing was written. Retry after the other writer finishes, or remove the lock only after confirming no writer holds it.`,
        { cause: busy },
      );
    }
    await delay(25);
  }
}

export async function withMachineJsonLock<T>(
  file: string,
  operation: () => Promise<T>,
): Promise<T> {
  await mkdir(path.dirname(file), { recursive: true });
  const lock = machineJsonLockPath(file);
  await acquireWriteLock(lock);
  try {
    return await operation();
  } finally {
    releaseWriteLock(lock);
  }
}

export function machineJsonLockPath(file: string): string {
  return `${file}.lock`;
}
