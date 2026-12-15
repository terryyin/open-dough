// A launch reads its story and base in the same fresh Board snapshot.
import { parseBacklog } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { demandVerifiedTrunk, verifiedTrunk } from "./performedRefRead.ts";

export async function publishedMembership(
  refresh: ProjectRefresh,
  source: PublishedSource,
  identity: string,
  signal: AbortSignal,
) {
  const { trunk } = await demandVerifiedTrunk(
    refresh.trunks,
    refresh.pinned,
    source,
    signal,
    { fresh: true },
  );
  const { revision, backlog, unrecorded } = verifiedTrunk(trunk);
  if (unrecorded) throw new Error("Fresh confirmation could not be recorded.");
  const document = parseBacklog(backlog);
  return {
    revision,
    entry: document.entries.find((entry) => entry.identity === identity),
  };
}
