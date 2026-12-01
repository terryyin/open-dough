// The configured ref's judged history for a CI status read
// (`./intentCiStatusRead.ts`): the head the server's shared origin-trunk check
// verified (`./sharedVerifiedOriginTrunk.ts`), joined with the Board's
// refresh, and its first parents read from Review with local-only Git
// (`./localPinnedRecords.ts`). Any check that answers no verified head gives
// an unread judgment, so no provider history is asked.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { BranchHistory } from "./baseCiJudgment.ts";
import { judgedRevisions, unread } from "./baseCiNearest.ts";
import { firstParentHistory } from "./baseCiRevisionGit.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import type { SharedVerifiedOriginTrunk } from "./sharedVerifiedOriginTrunk.ts";

export function verifiedTrunkHistory(
  source: PublishedSource,
  pinned: PinnedTexts,
  trunks: SharedVerifiedOriginTrunk,
): BranchHistory {
  return async (signal) => {
    const demanded = await trunks.demand(source, pinned, signal);
    if (demanded.kind === "departed") {
      signal.throwIfAborted();
      throw signal.reason;
    }
    const trunk =
      demanded.kind === "observed" ? demanded.value.trunk : undefined;
    if (trunk?.kind !== "verified" || trunk.unrecorded === true)
      return unread(
        `The published head of ${source.ref} could not be verified`,
      );
    const commits = await firstParentHistory(
      trunk.revision,
      localRecordGitCall(source, signal),
      judgedRevisions,
    );
    return commits.length === 0
      ? unread(`No commit history was found for ${source.ref}`)
      : commits;
  };
}
