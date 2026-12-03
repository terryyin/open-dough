// The machine-wide inbox of held automatic starts
// (`../src/automaticStartMessage.ts`): one document of its own, so a message
// outlives the launch evidence it was taken from. An unreadable file is
// reported and preserved in place.
import { z } from "zod";
import {
  automaticStartMessageSchema,
  type AutomaticStartMessage,
  type AutomaticStartMessagesAnswer,
} from "../src/automaticStartMessage.ts";
import type { LaunchAttemptRecord } from "../src/launchOutcome.ts";
import { keptAutomaticStart } from "./keptAutomaticStart.ts";
import { machineDashboardPath } from "./machineHome.ts";
import { automaticStartMessagesDocument } from "./durableDashboardDocuments.ts";
import {
  leaveMachineJson,
  readMachineJson,
  replaceMachineJson,
  type MachineJsonStore,
} from "./machineJsonStore.ts";

const storedMessagesSchema = z.record(z.string(), automaticStartMessageSchema);
type StoredMessages = z.infer<typeof storedMessagesSchema>;

export function machineAutomaticStartMessagesFile(): string {
  return machineDashboardPath(automaticStartMessagesDocument);
}

const messagesStore = (file: string): MachineJsonStore<StoredMessages> => ({
  file,
  schema: storedMessagesSchema,
  empty: {},
  unreadable: "preserve",
  durable: true,
});

// The unread message a kept attempt's held automatic start explains, if any.
export function heldStartMessages(
  attempts: readonly LaunchAttemptRecord[],
): AutomaticStartMessage[] {
  return attempts.flatMap((reporting) => {
    const start = keptAutomaticStart(reporting, attempts);
    if (start?.outcome?.state !== "held") return [];
    return [
      {
        id: reporting.id,
        project: reporting.request.source,
        identity: start.nextStory,
        title: start.title ?? start.nextStory,
        reason: start.outcome.reason,
        detail: start.outcome.detail,
        heldAt: start.decidedAt,
        read: false,
      },
    ];
  });
}

// Saves the messages whose keys the inbox lacks, comparing under its lock,
// and answers only those newly saved. A failed write saves none and throws.
export async function saveAutomaticStartMessages(
  file: string,
  candidates: readonly AutomaticStartMessage[],
): Promise<AutomaticStartMessage[]> {
  let saved: AutomaticStartMessage[] = [];
  await replaceMachineJson(messagesStore(file), (stored) => {
    saved = candidates.filter(({ id }) => stored[id] === undefined);
    if (saved.length === 0) return leaveMachineJson;
    return {
      ...stored,
      ...Object.fromEntries(saved.map((message) => [message.id, message])),
    };
  });
  return saved;
}

// The typed inbox read: every saved message, newest first. The launch
// boundary admits its same-origin GET (`./launchExactReads.ts`).
export async function automaticStartMessages(
  file: string,
): Promise<AutomaticStartMessagesAnswer> {
  const read = await readMachineJson(messagesStore(file));
  if (read.kind === "unreadable") return read;
  return {
    kind: "messages",
    messages: Object.values(read.document).sort((a, b) =>
      b.heldAt.localeCompare(a.heldAt),
    ),
  };
}

// Keeps that the developer read the saved message `id`, answering the inbox
// as it then stands. Marking again, or a message the inbox lacks, changes
// nothing; no later save or mark makes a read message unread.
export async function markAutomaticStartMessageRead(
  file: string,
  id: string,
): Promise<AutomaticStartMessagesAnswer> {
  await replaceMachineJson(messagesStore(file), (stored) => {
    const message = stored[id];
    if (message === undefined || message.read) return leaveMachineJson;
    return { ...stored, [id]: { ...message, read: true } };
  });
  return automaticStartMessages(file);
}
