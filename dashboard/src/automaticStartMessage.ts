// A saved explanation of why the automatic start of a named next story was
// held (`./automaticStart.ts`), kept on this machine apart from the launch
// evidence it came from, keyed by the reporting attempt that evaluated it.
import { z } from "zod";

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
export type AutomaticStartMessagesAnswer =
  | {
      readonly kind: "messages";
      readonly messages: readonly AutomaticStartMessage[];
    }
  | { readonly kind: "unreadable" };
