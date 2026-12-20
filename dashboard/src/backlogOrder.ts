import { z } from "zod";
import { commitShaPattern } from "./authenticatedReadRules.ts";

export const backlogOrderEndpoint = "/__backlog-order";

const revision = z.string().regex(commitShaPattern);

export const backlogOrderRequestSchema = z.strictObject({
  source: z.string().min(1),
  baseRevision: revision,
  identities: z
    .array(z.string().regex(/\S/))
    .min(1)
    .refine((order) => new Set(order).size === order.length)
    .readonly(),
});

export type BacklogOrderRequest = z.infer<typeof backlogOrderRequestSchema>;

export const backlogOrderResultSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("accepted"), revision }),
  z.strictObject({ status: z.literal("incoming") }),
  z.strictObject({
    status: z.literal("conflict"),
    message: z.string().min(1),
    incoming: revision,
  }),
  z.strictObject({ status: z.literal("failed"), message: z.string().min(1) }),
  z.strictObject({
    status: z.literal("uncertain"),
    message: z.string().min(1),
  }),
]);

export type BacklogOrderResult = z.infer<typeof backlogOrderResultSchema>;
