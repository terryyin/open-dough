// The published-session listing read for the local authenticated read
// boundary (`./requestedRead.ts`): with `sessions=published` and a pinned
// revision, every session close record the configured project published
// beside its backlog, listed through `listedSessionRecords`
// (`./recordsBesideBacklog.ts`) and read through the same pinned GitHub path
// as listed records and the done catalog (`./pinnedTexts.ts`). Records are
// read a few at a time through `mapPool` at the listed-records concurrency
// (`./listedRecordsRead.ts`). Each record is validated against the one
// record contract (`../src/publishedSessionRecord.ts`) and must sit at the
// path the producer names for its UUID; any other file there is skipped. A read
// naming stories (`history`, `../src/sessionHistory.ts`) answers only theirs,
// chosen from the same pinned texts every other read of the revision uses. A
// revision that lists no session directory (GitHub's 404) answers an empty
// listing. The performed read (`./performedRead.ts`) answers it here.

import {
  publishedSessionsRead,
  readingPathAt,
} from "../src/authenticatedReadRules.ts";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { mapPool } from "../src/boundedPool.ts";
import { sessionHistoryFrom, storyHistoryKey } from "../src/sessionHistory.ts";
import { listedReadConcurrency } from "./listedRecordsRead.ts";
import { parsePinnedListing } from "./listedReadParameters.ts";
import type { ListedPath } from "./pinnedTexts.ts";
import { publishedRecordFromText } from "./publishedSessionRecordText.ts";
import type { PinnedLister } from "./reachablePaths.ts";
import {
  listedSessionRecords,
  sessionRecordDirectoryOf,
} from "./recordsBesideBacklog.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import { refused, type RefusedParameters } from "./refusedParameters.ts";

export type PublishedSessionsRead = {
  readonly kind: "published-sessions-at";
  readonly revision: string;
  // The history keys of the stories whose records are asked for; every record
  // when the read names none.
  readonly stories?: ReadonlySet<string>;
};

const refusal =
  "A published session read names only a pinned revision and its stories.";

// The published-session listing a request names, undefined when it names none.
export function parsePublishedSessionsRead(
  params: URLSearchParams,
): PublishedSessionsRead | RefusedParameters | undefined {
  const read = parsePinnedListing(params, {
    ...publishedSessionsRead,
    refusal,
  });
  if (read === undefined || "kind" in read) return read;
  const history = sessionHistoryFrom(params);
  if (history === "oversized")
    return refused("A published session read names too many stories.");
  if (history === "malformed" || history.latest > 0) return refused(refusal);
  return {
    kind: "published-sessions-at",
    revision: read.revision,
    ...(history.keys.size > 0 && { stories: history.keys }),
  };
}

export function readingPublishedSessionsOf(
  backlogPath: string,
  { revision }: PublishedSessionsRead,
): string {
  return readingPathAt(sessionRecordDirectoryOf({ backlogPath }), revision);
}

// Every valid session record the read asks for, listed at the source's
// revision through pinned GitHub listing and blob reads, in path order.
export async function performPublishedSessionsRead(
  source: Pick<PublishedSource, "id" | "backlogPath">,
  { revision, stories }: PublishedSessionsRead,
  listPinned: PinnedLister,
  readBlob: (file: ListedPath) => Promise<string>,
): Promise<Outcome> {
  const listed = await listedSessionRecords(source, listPinned);
  const records = await mapPool(listed, listedReadConcurrency, async (file) =>
    publishedRecordFromText(
      source.backlogPath,
      file.path,
      await readBlob(file),
    ),
  );
  const asked = ({ story }: PublishedSessionRecord) =>
    stories === undefined ||
    (story !== undefined && stories.has(storyHistoryKey(source.id, story)));
  return answered({
    revision,
    sessions: records.filter((record) => record !== undefined).filter(asked),
  });
}
