import { reconcileReorder } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-reconcile-reorder.mjs";
import type { BacklogOrderResult } from "./backlogOrder.ts";
import type { PublishedWork, WorkEntry } from "./publishedWork.ts";

export type Draft = {
  readonly baseRevision: string;
  readonly baseText: string;
  readonly order: readonly string[];
  // The backlog the Board showed when Save was last submitted.
  readonly shownAtSave?: string;
  readonly publication?:
    BacklogOrderResult | { readonly status: "saving" | "checking" };
};

// Keep only the chosen order. A refresh still supplies every card and its
// facts, including which stories are now Taken.
export function displayedEntries(
  work: PublishedWork,
  draft: Draft | undefined,
): readonly WorkEntry[] {
  if (!draft) return work.backlog;
  const byIdentity = new Map(
    work.backlog.map((entry) => [entry.identity, entry]),
  );
  const entries: WorkEntry[] = [];
  for (const id of draft.order) {
    const entry = byIdentity.get(id);
    if (entry) entries.push(entry);
    byIdentity.delete(id);
  }
  return [...entries, ...byIdentity.values()];
}

// Nothing is in flight or unconfirmed, so this draft may be sent.
export function canSubmit({ publication }: Draft) {
  return (
    publication === undefined ||
    publication.status === "failed" ||
    publication.status === "conflict"
  );
}

// While a Save is unsettled, a changed backlog may be our own push.
export function hasIncomingChange(draft: Draft, shown: string) {
  return (
    draft.publication?.status === "incoming" ||
    (canSubmit(draft) && draft.baseText !== shown)
  );
}

// An accepted order is held until the Board catches up with it. The Board may
// have shown the same moves before Save, and then no later change is due.
export function boardCaughtUp(
  { baseText, order, shownAtSave }: Draft,
  shown: string,
) {
  if (shown !== shownAtSave) return true;
  try {
    return !reconcileReorder(baseText, order, shown).changed;
  } catch {
    return false;
  }
}
