// The details of the done records Recently done shows, and of the one a
// story selected in Intent needs (`./useIntentStoryLens.ts`): each record its
// shown entries or toolbar need (`./recentlyDoneView.ts`) is read once, by the file
// name and Git blob its catalog names (`./doneStories.ts`), at the revision
// that catalog was read at, through the page's done record read
// (`./pageReads.tsx`). Records nobody asked for are never
// read, and needed records wait, still reading, until the caller says they
// may be read (`readable`).
//
// What a record says stays known while that project stays shown: a record's
// text is the blob it is kept by, so a later revision listing the same blob
// shows it without another read. Showing another project forgets those
// settled records at once, so a return asks again instead of keeping them
// until the other project's read settles. A newer revision or another project
// also abandons the reads still under way for the last one; their answers
// change nothing shown. Each newly asked group of records is one read under
// the shared wait bound (`./readWaitBound.ts`), so a failed or stalled read
// leaves those records a gap, said once with the reason, while every record
// already read stays shown. A failed read is known only at the revision it
// was asked at: a newer revision of the same project asks again for the
// failed records it still needs, while what read records and refused records
// say keeps its blob reuse. At the same revision, nothing reads them again
// until the developer retries, which asks again for exactly the failed
// records still needed. Each story read is also kept for the page
// (`./doneStoriesRead.ts`), where readers that read nothing find it.

import { useCallback, useEffect, useRef, useState } from "react";
import { doneRecordsPerRead } from "./authenticatedReadRules.ts";
import { doneRecordOf, type DoneRecordRead } from "./doneRecord.ts";
import { doneRecordsGapProblem, type NamedDoneRecord } from "./doneStories.ts";
import {
  doneRecordKey as keyOf,
  useDoneStoriesRead,
} from "./doneStoriesRead.ts";
import { useDoneRecordReads } from "./pageReads.tsx";
import type { PublishedSource } from "./publishedSource.ts";
import { withinReadWait } from "./readWaitBound.ts";

type Settled =
  DoneRecordRead | { readonly status: "failed"; readonly problem: string };

// What is known of one needed record: what it says, that its read failed, or
// that it is still being read.
export type DoneDetail = Settled | { readonly status: "reading" };

// What a done story shows while its record is still being read.
export const readingDoneStory = "Reading done story…";

type Known = {
  readonly sourceId: string;
  // The revision the details were last settled at, which their failed reads
  // belong to.
  readonly revision: string;
  readonly details: ReadonlyMap<string, Settled>;
};

// What is known for the project and revision shown: nothing for another
// project, and, at a newer revision, every record's detail except a failed
// read, which the newer revision asks again.
function detailsAt(
  known: Known,
  sourceId: string,
  revision: string,
): ReadonlyMap<string, Settled> {
  if (known.sourceId !== sourceId) return new Map();
  if (known.revision === revision) return known.details;
  return withoutFailed(known.details);
}

// The details whose read did not fail, so their records are asked again.
const withoutFailed = (details: ReadonlyMap<string, Settled>) =>
  new Map([...details].filter(([, detail]) => detail.status !== "failed"));

type Batch = {
  readonly keys: readonly string[];
  readonly abandon: AbortController;
};

export function useDoneDetails(
  source: PublishedSource,
  revision: string,
  needed: readonly NamedDoneRecord[],
  readable: boolean,
  // Read the selected story for the toolbar without counting it among the
  // Board's visible record reads.
  alsoRead?: NamedDoneRecord,
) {
  const { readBodies } = useDoneRecordReads();
  const pageRead = useDoneStoriesRead(source.id);
  const [known, setKnown] = useState<Known>({
    sourceId: source.id,
    revision,
    details: new Map(),
  });
  // Forget the previous project's settled records on this render. A later
  // read must not be what drops them: returning first would show the old
  // bodies and ask for nothing.
  if (known.sourceId !== source.id) {
    setKnown({ sourceId: source.id, revision, details: new Map() });
  }
  const details = detailsAt(known, source.id, revision);
  // The records being read now, kept as they change so a read is never asked
  // twice.
  const batches = useRef(new Set<Batch>());

  // A newer revision or another project, or leaving the Board,
  // abandons every read still under way.
  useEffect(() => {
    const started = batches.current;
    return () => {
      for (const batch of started) batch.abandon.abort();
      started.clear();
    };
  }, [source.id, revision]);

  const neededKey = needed.map(keyOf).join("\n");
  const alsoReadKey = alsoRead === undefined ? undefined : keyOf(alsoRead);
  useEffect(() => {
    if (!readable) return;
    const asking = new Set([...batches.current].flatMap(({ keys }) => keys));
    const needsRead = (record: NamedDoneRecord) => {
      const key = keyOf(record);
      return !details.has(key) && !asking.has(key);
    };
    const readBatch = (records: readonly NamedDoneRecord[]) => {
      const batch: Batch = {
        keys: records.map(keyOf),
        abandon: new AbortController(),
      };
      batches.current.add(batch);
      for (const key of batch.keys) asking.add(key);
      const settle = (each: (record: NamedDoneRecord) => Settled) => {
        const settled = records.map(
          (record) => [keyOf(record), each(record)] as const,
        );
        setKnown((last) => {
          const next = new Map(detailsAt(last, source.id, revision));
          for (const [key, detail] of settled) next.set(key, detail);
          return { sourceId: source.id, revision, details: next };
        });
        pageRead.add(
          settled.flatMap(([key, detail]) =>
            detail.status === "read" ? [[key, detail.story] as const] : [],
          ),
        );
      };
      void withinReadWait(batch.abandon.signal, async (untilEither, bound) => {
        try {
          const texts = await readBodies(
            source,
            revision,
            records.map(({ fileName }) => fileName),
            untilEither,
          );
          if (batch.abandon.signal.aborted) return;
          const byName = new Map(
            texts.map(({ path, text }) => [path.split("/").pop(), text]),
          );
          settle(({ fileName }) =>
            doneRecordOf(fileName, byName.get(fileName) ?? ""),
          );
        } catch (error) {
          if (batch.abandon.signal.aborted) return;
          const problem = doneRecordsGapProblem(error, untilEither, bound);
          settle(() => ({ status: "failed", problem }));
        } finally {
          batches.current.delete(batch);
        }
      });
    };
    const unread = needed.filter(needsRead);
    for (let first = 0; first < unread.length; first += doneRecordsPerRead) {
      readBatch(unread.slice(first, first + doneRecordsPerRead));
    }
    // A held or failed toolbar read must let the visible records settle.
    if (alsoRead !== undefined && needsRead(alsoRead)) readBatch([alsoRead]);
  }, [
    source.id,
    revision,
    neededKey,
    alsoReadKey,
    known,
    readable,
    readBodies,
    pageRead,
  ]);

  const detailOf = (record: NamedDoneRecord): DoneDetail => {
    const key = keyOf(record);
    return details.get(key) ?? { status: "reading" };
  };
  const failed = needed.flatMap((record) => {
    const detail = details.get(keyOf(record));
    return detail?.status === "failed" ? [detail.problem] : [];
  });

  // Asks again for the needed records whose read failed, and only those.
  const retry = useCallback(() => {
    setKnown((last) =>
      last.sourceId === source.id
        ? { ...last, details: withoutFailed(last.details) }
        : last,
    );
  }, [source.id]);

  return {
    detailOf,
    // Whether any needed record is still being read.
    reading: needed.some((record) => !details.has(keyOf(record))),
    // Why the needed records that could not be read were not, and how many.
    failed:
      failed.length === 0
        ? undefined
        : { count: failed.length, problem: failed[0] ?? "" },
    retry,
  };
}
