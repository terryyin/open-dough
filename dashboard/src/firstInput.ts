import { z } from "zod";

export const firstInputSchema = z.object({
  // not-requested is intentional blank launch intent, never a retryable input.
  state: z.enum(["awaiting", "confirmed", "uncertain", "not-requested"]),
  // Awaiting blank materialization must never submit a saved empty turn.
  intent: z.literal("blank").optional(),
  turnId: z.string().optional(),
  // Exact launch intent retained for native history reconciliation.
  instruction: z.string().optional(),
  explanation: z.string().optional(),
});
export type FirstInput = z.infer<typeof firstInputSchema>;
