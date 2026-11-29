// The Board's projection of one origin-trunk refresh: a confirmed snapshot
// admits its backlog into the pinned texts and observes the project revision.
// Remote candidate verification and confirmation stay in
// `./originTrunkConfirmation.ts`, so other readers can take the same snapshot
// without this projection.
import type { PublishedSource } from "../src/publishedSource.ts";
import { observeProjectRevision } from "./observedSessionLandings.ts";
import type { ConfirmedOriginTrunk } from "./originTrunkConfirmation.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";

export function projectOnBoard(
  source: PublishedSource,
  pinned: PinnedTexts,
  trunk: ConfirmedOriginTrunk,
): ConfirmedOriginTrunk {
  if (trunk.kind !== "verified") return trunk;
  pinned.remember(source, trunk.revision, source.backlogPath, trunk.backlog);
  observeProjectRevision(pinned, source, trunk.revision);
  return trunk;
}
