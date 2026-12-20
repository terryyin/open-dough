import { z } from "zod";

export const hostedOutcomeSchema = z.object({
  outcome: z.enum(["succeeded", "failed"]),
  observedAt: z.iso.datetime(),
});
