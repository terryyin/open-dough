// The read of this machine's held automatic start messages
// (`./automaticStartMessage.ts`); the authenticated implementation binds the
// launch boundary's same-origin inbox read.
import {
  automaticStartMessagesAnswerSchema,
  automaticStartMessagesEndpoint,
  type AutomaticStartMessagesAnswer,
} from "./automaticStartMessage.ts";
import { refusalMessage } from "./refusalMessage.ts";

export const messagesNotRead = "Messages could not be read.";

export type AutomaticStartMessagesReadSource = (
  signal: AbortSignal,
) => Promise<AutomaticStartMessagesAnswer>;

export const authenticatedAutomaticStartMessagesReads: AutomaticStartMessagesReadSource =
  async (signal) => {
    const response = await fetch(automaticStartMessagesEndpoint, { signal });
    const answer: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw new Error(refusalMessage(answer, messagesNotRead));
    return automaticStartMessagesAnswerSchema.parse(answer);
  };
