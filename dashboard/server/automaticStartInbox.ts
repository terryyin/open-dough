// The server-owned observation that saves each held automatic start the
// machine keeps (`./keptAutomaticStart.ts`) into the inbox
// (`./automaticStartMessages.ts`), on startup and then repeatedly
// (`./repeatingCheck.ts`), so a delayed refusal or a write that failed is
// saved at a later observation. It only reads launch evidence and starts
// nothing; attempts past retention supply no new message. Each newly saved
// message, and only that, is then offered once to Open Dough's notification
// sender (`./terminalNotifier.ts`) with the serving dashboard's story URL; a
// refused or unreachable sender leaves the saved message as it is. Closing
// aborts the loop and any pending send.
import type { AutomaticStartMessage } from "../src/automaticStartMessage.ts";
import { dashboardDestinationUrl } from "../src/dashboardDestination.ts";
import {
  heldStartMessages,
  saveAutomaticStartMessages,
} from "./automaticStartMessages.ts";
import { withKeptAttempts } from "./launchAttemptStore.ts";
import { repeatUntilStopped } from "./repeatingCheck.ts";
import {
  sendTerminalNotification,
  type TerminalNotificationContent,
  type TerminalNotificationSender,
} from "./terminalNotifier.ts";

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

export function heldStartNotification(
  { identity, project, reason, title }: AutomaticStartMessage,
  origin: string,
): TerminalNotificationContent {
  return {
    title: `Automatic start held · ${title}`,
    message: reason,
    destination: dashboardDestinationUrl(origin, project, identity),
  };
}

// One observation that offers each newly saved message to the sender, after
// it is saved, while a serving dashboard origin exists. A refusal's
// explanation is not acted on.
export async function observeAndNotify(
  file: string,
  origin: () => string | undefined,
  send: TerminalNotificationSender,
  signal: AbortSignal,
): Promise<void> {
  for (const message of await observeHeldStarts(file)) {
    const at = origin();
    if (signal.aborted) return;
    if (at !== undefined)
      await send(heldStartNotification(message, at), signal);
  }
}

export class AutomaticStartInbox {
  private readonly stopped = new AbortController();

  constructor(
    file: string,
    origin: () => string | undefined,
    send: TerminalNotificationSender = sendTerminalNotification,
  ) {
    const { signal } = this.stopped;
    void repeatUntilStopped(
      signal,
      () => observeMs,
      async () => {
        await observeAndNotify(file, origin, send, signal);
        return undefined;
      },
    );
  }

  close(): void {
    this.stopped.abort();
  }
}
