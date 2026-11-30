// The read of this machine's held automatic start messages
// (`./automaticStartMessage.ts`); the authenticated implementation binds the
// launch boundary's same-origin inbox read.
import {
  automaticStartMessageReadEndpoint,
  automaticStartMessagesAnswerSchema,
  automaticStartMessagesEndpoint,
  type AutomaticStartMessagesAnswer,
} from "./automaticStartMessage.ts";
import { refusalMessage } from "./refusalMessage.ts";

export const messagesNotRead = "Messages could not be read.";

export type AutomaticStartMessagesReadSource = (
  signal: AbortSignal,
) => Promise<AutomaticStartMessagesAnswer>;

export const messageNotMarked = "The message could not be marked read.";

// Keeps on this machine that the message `id` was read, answering the inbox.
export type AutomaticStartMessageReadMarks = (
  id: string,
) => Promise<AutomaticStartMessagesAnswer>;

export const authenticatedAutomaticStartMessageReadMarks: AutomaticStartMessageReadMarks =
  async (id) => {
    const response = await fetch(automaticStartMessageReadEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const answer: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw new Error(refusalMessage(answer, messageNotMarked));
    return automaticStartMessagesAnswerSchema.parse(answer);
  };

export const authenticatedAutomaticStartMessagesReads: AutomaticStartMessagesReadSource =
  async (signal) => {
    const response = await fetch(automaticStartMessagesEndpoint, { signal });
    const answer: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw new Error(refusalMessage(answer, messagesNotRead));
    return automaticStartMessagesAnswerSchema.parse(answer);
  };
