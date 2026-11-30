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
  pinned: Pick<PinnedTexts, "reader" | "usesLocalRecords">,
  source: PublishedSource,
  {
    kind,
    revision,
    path,
  }: Extract<RequestedRead, { kind: "file-at" | "commit-time-at" }>,
  signal: AbortSignal,
): Promise<Outcome> {
  const readPinned = pinned.reader(source, revision, signal);
  const backlog = (await pinned.usesLocalRecords(source, revision, signal))
    ? await readPinned(source.backlogPath).catch((error: unknown) => {
        if (!isMissingPinnedRecord(error)) throw error;
        return undefined;
      })
    : undefined;
  const boardRecord =
    backlog !== undefined &&
    (await pathReachableFromRevision(
      source,
      revision,
      path,
      backlog,
      readPinned,
    ));
  const readLocal = (file: string) =>
    recordTextAt(source, revision, file, signal);
  if (!boardRecord) {
    const tree = await publishedTree(source, revision, signal).catch(() => {
      signal.throwIfAborted();
      throw new PinnedRecordFailure("unavailable");
    });
    if (tree === undefined) return unpublishedRevision;
    const selected = await pathSelectedByIntentLocations(path, readLocal);
    signal.throwIfAborted();
    if (!selected) return unreachable;
  }
  if (kind === "commit-time-at") {
    return answered({
      revision,
      path,
      committedAt: await recordLastCommitAt(source, revision, path, signal),
    });
  }
  try {
    const text = await (boardRecord ? readPinned : readLocal)(path);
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
