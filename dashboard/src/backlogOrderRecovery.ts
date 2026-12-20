import {
  ReorderConflict,
  reconcileReorder,
} from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-reconcile-reorder.mjs";
import { readWaitLimitMs } from "./authenticatedReadRules.ts";
import type { BacklogOrderResult } from "./backlogOrder.ts";
import type { PublishedObservationReadSource } from "./publishedObservationReadSource.ts";
import type { PublishedSource } from "./publishedSource.ts";

// A lost response may hide a successful push. Only a new check, under the same
// rules as Save, can tell us whether origin already holds the draft's moves.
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
    return publicationOn(snapshot, baseText, order);
  } catch {
    return unknown;
  }
}

function publicationOn(
  { backlog, revision }: { backlog: string; revision: string },
  baseText: string,
  order: readonly string[],
): BacklogOrderResult {
  try {
    return reconcileReorder(baseText, order, backlog).changed
      ? {
          status: "failed",
          message: "Origin does not have your order yet. Save to retry.",
        }
      : { status: "accepted", revision };
  } catch (error) {
    if (!(error instanceof ReorderConflict)) throw error;
    return { status: "conflict", message: error.message, incoming: revision };
  }
}
