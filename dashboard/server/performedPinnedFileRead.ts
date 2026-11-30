import type { PublishedSource } from "../src/publishedSource.ts";
import { pathSelectedByIntentLocations } from "./intentLocationSelection.ts";
import {
  isMissingPinnedRecord,
  PinnedRecordFailure,
  recordLastCommitAt,
  recordTextAt,
} from "./localPinnedRecords.ts";
import type { PinnedTexts } from "./pinnedTexts.ts";
import { publishedTree, unpublishedRevision } from "./publishedTree.ts";
import { pathReachableFromRevision } from "./reachablePaths.ts";
import { answered, unreachable, type Outcome } from "./readOutcome.ts";
import type { RequestedRead } from "./requestedRead.ts";

// The selected revision's backlog and Intent locations decide which files
// and commit times can be read there.
export async function performPinnedFileRead(
  pinned: Pick<PinnedTexts, "reader" | "providerReader" | "usesLocalRecords">,
  source: PublishedSource,
  {
    kind,
    revision,
    path,
  }: Extract<RequestedRead, { kind: "file-at" | "commit-time-at" }>,
  signal: AbortSignal,
): Promise<Outcome> {
  const readPinned = pinned.reader(source, revision, signal);
  const local = await pinned.usesLocalRecords(source, revision, signal);
  const boardRecord =
    local &&
    (await pathReachableFromRevision(source, revision, path, readPinned));
  if (kind === "commit-time-at") {
    if (!boardRecord) {
      const tree = await publishedTree(source, revision, signal).catch(() => {
        signal.throwIfAborted();
        throw new PinnedRecordFailure("unavailable");
      });
      if (tree === undefined) return unpublishedRevision;
      if (
        !(await pathSelectedByIntentLocations(path, (setting) =>
          recordTextAt(source, revision, setting, signal),
        ))
      )
        return unreachable;
    }
    return answered({
      revision,
      path,
      committedAt: await recordLastCommitAt(source, revision, path, signal),
    });
  }
  const readProvider = pinned.providerReader(source, revision, signal);
  if (
    !boardRecord &&
    !(await pathSelectedByIntentLocations(
      path,
      local ? readPinned : readProvider,
    ))
  ) {
    return unreachable;
  }
  try {
    const text = await (boardRecord ? readPinned : readProvider)(path);
    return answered({ revision, path, text });
  } catch (error) {
    if (!isMissingPinnedRecord(error)) throw error;
    return {
      kind: "refused",
      status: 404,
      message: "Published record not found at this revision.",
    };
  }
}
