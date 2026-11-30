// The server-owned observation that saves each held automatic start the
// machine keeps (`./keptAutomaticStart.ts`) into the inbox
// (`./automaticStartMessages.ts`), on startup and then repeatedly
// (`./repeatingCheck.ts`), so a delayed refusal or a write that failed is
// saved at a later observation. It only reads launch evidence and starts
// nothing; attempts past retention supply no new message.
import type { AutomaticStartMessage } from "../src/automaticStartMessage.ts";
import {
  heldStartMessages,
  saveAutomaticStartMessages,
} from "./automaticStartMessages.ts";
import { withKeptAttempts } from "./launchAttemptStore.ts";
import { repeatUntilStopped } from "./repeatingCheck.ts";

const observeMs = 5_000;

// One observation: the messages it newly saved.
export async function observeHeldStarts(
  file: string,
): Promise<AutomaticStartMessage[]> {
  const candidates = await withKeptAttempts((attempts) =>
    Promise.resolve(heldStartMessages(attempts ?? [])),
  );
  return saveAutomaticStartMessages(file, candidates);
}

export class AutomaticStartInbox {
  private readonly stopped = new AbortController();

  constructor(file: string) {
    void repeatUntilStopped(
      this.stopped.signal,
      () => observeMs,
      async () => {
        await observeHeldStarts(file);
        return undefined;
      },
    );
  }

  close(): void {
    this.stopped.abort();
  }
}
