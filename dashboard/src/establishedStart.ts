// What a story's workflow start established before its session, a claimed or
// one-shot execution or preparation, as its launch record keeps it.
import { z } from "zod";
import { executionModeSchema } from "./executionMode.ts";
import { sessionPolicySchema } from "./launchRequest.ts";
import type { EstablishedSession } from "./unattachedSession.ts";

// What a one-shot start of either workflow established: no assignment was
// published, so it names no publisher, published revision, or agent. It
// names the workspace's actual role (an isolated owned workspace or the
// execution checkout taken as it is), the selected landing, and, when the start
// reported them, the revision the result builds on and the fetched trunk.
const oneShotContext = {
  tracking: z.literal("one-shot"),
  identity: z.string().min(1),
  workspace: z.string().min(1),
  role: sessionPolicySchema.shape.workspace,
  branch: z.string().min(1),
  remote: z.string().min(1),
  target: z.string().min(1),
  landing: sessionPolicySchema.shape.landing,
  startingRevision: z.string().min(1).optional(),
};

// The start a workflow established before its session
// (`../server/executionStart.ts`): the published claim and the workspace the
// session runs in, as the installed skill's start command reported them, kept
// with the launch record and handed to the session in its instruction. A
// one-shot start publishes no claim (`tracking: "one-shot"`); a record
// without `tracking` is a published claim's.
const claimedStartSchema = z.object({
  identity: z.string().min(1),
  publisherId: z.string().min(1),
  workspace: z.string().min(1),
  branch: z.string().min(1),
  mode: executionModeSchema,
  remote: z.string().min(1),
  target: z.string().min(1),
  publishedSha: z.string().min(1),
  agent: z.string().min(1).optional(),
  plan: z.string().min(1).optional(),
  startingRevision: z.string().min(1).optional(),
  candidateSha: z.string().min(1).optional(),
  changedSinceReview: z.boolean().optional(),
});

export const establishedStartSchema = z.union([
  z.object({
    ...oneShotContext,
    mode: z.literal("story-branch"),
    fetched: z.string().min(1).optional(),
  }),
  claimedStartSchema,
]);

export type EstablishedStart = z.infer<typeof establishedStartSchema>;

// The preparation a refinement launch established before its session
// (`../server/preparationStart.ts`): the workspace the session runs in and the
// announcement published for it, kept with the launch record. It carries no
// publisher, mode, or plan; `publishedSha` is absent when the workspace
// already held the assignment. A one-shot preparation publishes no
// announcement (`tracking: "one-shot"`).
export const establishedPreparationSchema = z.union([
  z.object(oneShotContext),
  z.object({
    identity: z.string().min(1),
    workspace: z.string().min(1),
    branch: z.string().min(1),
    remote: z.string().min(1),
    target: z.string().min(1),
    publishedSha: z.string().min(1).optional(),
    agent: z.string().min(1).optional(),
  }),
]);

export type EstablishedPreparation = z.infer<
  typeof establishedPreparationSchema
>;

// The facts every established start or preparation shares, with the agent
// its published assignment names, if any: a one-shot one, or none
// established, names none.
export type EstablishedContext = EstablishedStart | EstablishedPreparation;

export function assignedAgent(
  established: EstablishedContext | undefined,
): string | undefined {
  return established !== undefined && "agent" in established
    ? established.agent
    : undefined;
}

// Whether established facts name a one-shot context rather than an assignment.
// An established session has no tracking and is never one-shot.
export function isEstablishedOneShot(
  established: EstablishedContext | EstablishedSession,
): established is Extract<EstablishedContext, { tracking: "one-shot" }> {
  return "tracking" in established;
}
