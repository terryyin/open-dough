// Story review states on a revision stream that asked for them
// (`./requestedRevisionStream.ts`): every configured project's states as the
// first event, then the changed project's states after each change this
// server saves (`./reviewStateChanges.ts`), until the response ends. A
// change saved while the opening states are read follows them.

import type { ServerResponse } from "node:http";
import type { StoryReviewStatesEvent } from "../src/storyReviewState.ts";
import type { ReviewStateChanges } from "./reviewStateChanges.ts";
import { writeReviewStatesEvent } from "./revisionStreamEvents.ts";
import { configuredReviewStates } from "./storyReviewStates.ts";

export async function openReviewStates(
  res: ServerResponse,
  changes: ReviewStateChanges,
): Promise<void> {
  if (res.writableEnded || res.destroyed) return;
  let pending: StoryReviewStatesEvent[] | undefined = [];
  const unsubscribe = changes.subscribe((project, answer) => {
    const event = { projects: { [project]: answer } };
    if (pending === undefined) writeReviewStatesEvent(res, event);
    else pending.push(event);
  });
  res.on("close", unsubscribe);
  try {
    writeReviewStatesEvent(res, await configuredReviewStates(changes));
  } finally {
    const later = pending;
    pending = undefined;
    for (const event of later) writeReviewStatesEvent(res, event);
  }
}
