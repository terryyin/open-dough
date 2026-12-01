// The server-owned observation that saves each held automatic start the
// machine keeps (`./keptAutomaticStart.ts`) into the inbox
// (`./automaticStartMessages.ts`), on startup and then repeatedly
// (`./repeatingCheck.ts`), so a delayed refusal or a write that failed is
// saved at a later observation. It only reads launch evidence and starts
// nothing; attempts past retention supply no new message. An observation
// saves only once a serving dashboard origin exists, so each newly saved
// message, and only that, is then offered once to Open Dough's notification
// sender (`./terminalNotifier.ts`), titled with its project's label, with the
// serving dashboard's story URL; a refused or unreachable sender leaves the
// saved message as it is. A completed report's automatic start nudges an
// observation once it settles (`./completionReporting.ts`). Closing aborts the
// loop and any pending send.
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

// The period between observations. A waiting test bounds its wait by it.
export const heldStartObserveMs = 5_000;

// One observation: the messages it newly saved.
export async function observeHeldStarts(
  file: string,
): Promise<AutomaticStartMessage[]> {
  const candidates = await withKeptAttempts((attempts) =>
    Promise.resolve(heldStartMessages(attempts ?? [])),
  );
  return saveAutomaticStartMessages(file, candidates);
}

// The name the developer knows a project by.
export type ProjectLabel = (project: string) => string;

export function heldStartNotification(
  { identity, project, reason, title }: AutomaticStartMessage,
  origin: string,
  label: ProjectLabel,
): TerminalNotificationContent {
  return {
    title: `${label(project)} · Automatic start held · ${title}`,
    message: reason,
    destination: dashboardDestinationUrl(origin, project, identity),
  };
}

// One observation, once a serving dashboard origin exists, that saves the
// held starts and then offers each newly saved message to the sender. A
// refusal's explanation is not acted on.
export async function observeAndNotify(
  file: string,
  origin: () => string | undefined,
  label: ProjectLabel,
  send: TerminalNotificationSender,
  signal: AbortSignal,
): Promise<void> {
  const at = origin();
  if (at === undefined) return;
  for (const message of await observeHeldStarts(file)) {
    if (signal.aborted) return;
    await send(heldStartNotification(message, at, label), signal);
  }
}

export class AutomaticStartInbox {
  private readonly stopped = new AbortController();
  private readonly observe: () => Promise<void>;
  private running: Promise<void> = Promise.resolve();

  constructor(
    file: string,
    origin: () => string | undefined,
    label: ProjectLabel,
    send: TerminalNotificationSender = sendTerminalNotification,
  ) {
    const { signal } = this.stopped;
    this.observe = () => observeAndNotify(file, origin, label, send, signal);
    void repeatUntilStopped(
      signal,
      () => heldStartObserveMs,
      async () => {
        await this.observed();
        return undefined;
      },
    );
  }

  // Observes now, once the observation under way ends, so a start just held
  // is offered at once rather than at the next repeat.
  nudge(): Promise<void> | undefined {
    if (this.stopped.signal.aborted) return;
    return this.observed().catch(() => undefined);
  }

  close(): void {
    this.stopped.abort();
  }

  // Observations never overlap, so each newly saved message is offered once.
  private observed(): Promise<void> {
    const next = this.running.then(this.observe, this.observe);
    this.running = next;
    return next;
  }
}
