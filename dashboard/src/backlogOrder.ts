import { z } from "zod";
import { commitShaPattern } from "./authenticatedReadRules.ts";

export const backlogOrderEndpoint = "/__backlog-order";

export const revisionSchema = z.string().regex(commitShaPattern);

// Every queued story, in the chosen order.
export const backlogIdentitiesSchema = z
  .array(z.string().regex(/\S/))
  .min(1)
  .refine((order) => new Set(order).size === order.length)
  .readonly();

export const backlogOrderRequestSchema = z.strictObject({
  source: z.string().min(1),
  baseRevision: revisionSchema,
  identities: backlogIdentitiesSchema,
});

export type BacklogOrderRequest = z.infer<typeof backlogOrderRequestSchema>;

export const backlogOrderResultSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("accepted"), revision: revisionSchema }),
  z.strictObject({
    status: z.literal("conflict"),
    message: z.string().min(1),
    incoming: revisionSchema,
  }),
  z.strictObject({ status: z.literal("failed"), message: z.string().min(1) }),
  z.strictObject({
    status: z.literal("uncertain"),
    message: z.string().min(1),
  }),
]);

export type BacklogOrderResult = z.infer<typeof backlogOrderResultSchema>;
