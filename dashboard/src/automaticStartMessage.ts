// A saved explanation of why the automatic start of a named next story was
// held (`./automaticStart.ts`), kept on this machine apart from the launch
// evidence it came from, keyed by the reporting attempt that evaluated it.
import { z } from "zod";

export const automaticStartMessagesEndpoint =
  "/__agent-launch/automatic-start-messages";

// Where a same-origin POST marks one saved message read; it answers the inbox.
export const automaticStartMessageReadEndpoint = `${automaticStartMessagesEndpoint}/read`;

export const automaticStartMessageReadSchema = z.strictObject({
  id: z.string().min(1),
});

export const automaticStartMessageSchema = z.strictObject({
  id: z.string().min(1),
  project: z.string().min(1),
  identity: z.string().min(1),
  title: z.string().min(1),
  reason: z.string().min(1),
  detail: z.string(),
  heldAt: z.iso.datetime(),
  read: z.boolean(),
});

export type AutomaticStartMessage = z.infer<typeof automaticStartMessageSchema>;

// Every saved message across projects, newest first, or that the machine
// store could not be read.
export const automaticStartMessagesAnswerSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("messages"),
    messages: z.array(automaticStartMessageSchema).readonly(),
  }),
  z.strictObject({ kind: z.literal("unreadable") }),
]);

export type AutomaticStartMessagesAnswer = z.infer<
  typeof automaticStartMessagesAnswerSchema
>;
