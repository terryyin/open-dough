// What a launch request carries when the Board hands a backlog reorder
// conflict to a session: the revision the order was drafted on, every queued
// story in the drafted order, and the published revision it conflicts with.
// The conflict alone decides the session: its admitted task's name and goal,
// its isolated workspace with automatic landing, and whether two requests are
// the same launch (`./launchRequest.ts`).

import { z } from "zod";
import { backlogIdentitiesSchema, revisionSchema } from "./backlogOrder.ts";
import {
  sameUnattachedPolicy,
  type UnattachedSessionPolicy,
} from "./launchRequestSessionPolicy.ts";

export const reorderConflictSchema = z.strictObject({
  baseRevision: revisionSchema,
  // The goal states the order on one line.
  identities: backlogIdentitiesSchema.refine((order) =>
    order.every((identity) => !/\p{Cc}/u.test(identity)),
  ),
  incoming: revisionSchema,
});

export type ReorderConflict = z.infer<typeof reorderConflictSchema>;

export const reorderConflictLabel = "Resolve backlog reorder conflict";

export const reorderConflictGoal = ({
  baseRevision,
  identities,
  incoming,
}: ReorderConflict): string =>
  `Combine a drafted backlog order with the order on origin. Base revision: ${baseRevision}. Incoming revision: ${incoming}. Drafted order, first to last: ${identities.join(", ")}`;

export function sameReorderConflict(
  a: ReorderConflict | undefined,
  b: ReorderConflict | undefined,
): boolean {
  if (a === undefined || b === undefined) return a === b;
  return (
    a.baseRevision === b.baseRevision &&
    a.incoming === b.incoming &&
    a.identities.length === b.identities.length &&
    a.identities.every((identity, index) => identity === b.identities[index])
  );
}

const reorderConflictPolicy: UnattachedSessionPolicy = {
  workspace: "isolated",
  landing: "auto-land",
};

type ReorderConflictChoices = {
  readonly reorderConflict?: ReorderConflict | undefined;
  readonly policy?: UnattachedSessionPolicy | undefined;
  readonly instruction?: unknown;
  readonly attachmentClaims?: unknown;
  readonly attachments?: unknown;
  readonly attachmentDigests?: unknown;
  readonly followUp?: unknown;
};

// Whether a request adds to its conflict something that would direct the
// session: other input, or another policy.
export function redirectsReorderConflict(
  request: ReorderConflictChoices,
): boolean {
  const { reorderConflict, policy } = request;
  return (
    reorderConflict !== undefined &&
    (request.instruction !== undefined ||
      request.attachmentClaims !== undefined ||
      request.attachments !== undefined ||
      request.attachmentDigests !== undefined ||
      request.followUp !== undefined ||
      (policy !== undefined &&
        !sameUnattachedPolicy(policy, reorderConflictPolicy)))
  );
}

// The request with the conflict's own policy, which it may leave out.
export const withReorderConflictPolicy = <
  Request extends ReorderConflictChoices,
>(
  request: Request,
): Request =>
  request.reorderConflict === undefined
    ? request
    : { ...request, policy: reorderConflictPolicy };
