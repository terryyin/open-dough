import { followUpStore } from "./ciFollowUpStore.ts";
import { historyStore } from "./landedCiHistoryStore.ts";
import {
  machineJsonLockPath,
  releaseWriteLock,
  tryAcquireWriteLock,
} from "./machineJsonLock.ts";
import {
  removeMachineJsonTemporaries,
  reportMachineJsonCleanupFailure,
} from "./machineJsonTemporaries.ts";

export async function removeInterruptedCiLedgerWrites(
  home?: string,
): Promise<void> {
  for (const { file } of [historyStore(home), followUpStore(home)]) {
    const lock = machineJsonLockPath(file);
    try {
      if (!tryAcquireWriteLock(lock)) continue;
      try {
        await removeMachineJsonTemporaries(file);
      } finally {
        releaseWriteLock(lock);
      }
    } catch (error) {
      reportMachineJsonCleanupFailure(lock, error);
    }
  }
}
