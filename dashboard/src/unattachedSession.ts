// An unattached session's establishment (`../server/unattachedStart.ts`): the
// one decision of whether a launch with no workflow establishes its session
// before the native session starts, and what that start established, kept
// with the launch record and handed to the session in its first input.

import { z } from "zod";
import {
  admitsAdHocStory,
  sameUnattachedPolicy,
  unattachedPolicyOf,
  unattachedSessionPolicySchema,
  type UnattachedSessionPolicy,
} from "./launchRequest.ts";
import type { FollowUpSource } from "./followUpRequest.ts";
import type { ReorderConflict } from "./reorderConflictRequest.ts";

// What an unattached launch decides its establishment from.
type UnattachedChoices = {
  readonly policy?: UnattachedSessionPolicy | undefined;
  readonly instruction?: string | undefined;
  readonly attachments?: readonly string[] | undefined;
  readonly followUp?: FollowUpSource | undefined;
  readonly reorderConflict?: ReorderConflict | undefined;
};

// Whether the policy is the one no selection makes: the execution checkout,
// waiting for review.
export function isDefaultUnattachedPolicy(
  policy: UnattachedSessionPolicy,
): boolean {
  return sameUnattachedPolicy(policy, unattachedPolicyOf({}));
}

// Whether an unattached launch establishes its session: the shared start
// runs for its place and the session is handed the "Established session"
// block. The default choices borrow the project checkout with no block.
// Story admission is independent of this choice.
export function establishesSession(request: UnattachedChoices): boolean {
  return !isDefaultUnattachedPolicy(unattachedPolicyOf(request));
}

// An independent launch starts its admission even with the default choices.
export const startsAdHocSession = (request: UnattachedChoices): boolean =>
  admitsAdHocStory(request) || establishesSession(request);

// Whether an unattached launch sends a first input: the developer's text, any
// attached images (their path list alone when text is blank), the context of
// the entry it follows up, or the instruction the server composes from a
// backlog reorder conflict. Establishment accompanies that input.
export function sendsFirstInput(request: UnattachedChoices): boolean {
  return (
    Boolean(request.instruction?.trim()) ||
    (request.attachments?.length ?? 0) > 0 ||
    request.followUp !== undefined ||
    request.reorderConflict !== undefined
  );
}

// What an unattached session's start established, as the installed start
// reported it: where the session works (an isolated owned workspace or the
// execution checkout taken as it is), its branch and trunk target, the landing
// the developer chose, the revision its results build on, and the fetched trunk.
// It describes the workspace and landing policy; admission has its own receipt.
export const establishedSessionSchema = z.object({
  workspace: z.string().min(1),
  role: unattachedSessionPolicySchema.shape.workspace,
  branch: z.string().min(1),
  remote: z.string().min(1),
  target: z.string().min(1),
  landing: unattachedSessionPolicySchema.shape.landing,
  startingRevision: z.string().min(1).optional(),
  fetched: z.string().min(1).optional(),
});

export type EstablishedSession = z.infer<typeof establishedSessionSchema>;
