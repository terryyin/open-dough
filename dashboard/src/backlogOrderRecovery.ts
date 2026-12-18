import { reorderQueue } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-place.mjs";
import { readWaitLimitMs } from "./authenticatedReadRules.ts";
import type { BacklogOrderResult } from "./backlogOrder.ts";
import type { PublishedObservationReadSource } from "./publishedObservationReadSource.ts";
import type { PublishedSource } from "./publishedSource.ts";

// A lost response may hide a successful push. Only a new check can tell us
// whether to clear the edit, offer another Save, or keep it for discard.
export async function checkBacklogOrder(
  readSnapshot: PublishedObservationReadSource["readSnapshot"],
  source: PublishedSource,
  { baseText, order }: { baseText: string; order: readonly string[] },
): Promise<BacklogOrderResult> {
  const unknown = {
    status: "uncertain",
    message: "Save unconfirmed. Could not verify the backlog on origin.",
  } as const;
  try {
    const snapshot = await readSnapshot(
      source,
      AbortSignal.timeout(readWaitLimitMs),
      undefined,
      true,
    );
    if (snapshot.unrecorded) return unknown;
    if (snapshot.backlog === baseText) {
      return {
        status: "failed",
        message: "Origin still has the original backlog. Save to retry.",
      };
    }
    return snapshot.backlog === reorderQueue(baseText, order).source
      ? { status: "accepted", revision: snapshot.revision }
      : { status: "incoming" };
  } catch {
    return unknown;
  }
}
