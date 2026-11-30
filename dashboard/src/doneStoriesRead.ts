// The done stories this page has read, per project, by the record file and
// Git blob that keep them: `./doneDetails.ts` adds each story it reads. A
// record's text is its blob, so what one reader read names the story for
// another without a read of its own, as the Dashboard action row names a
// selected Recently done story (`./SelectedStoryActions.tsx`).
import { useSyncExternalStore } from "react";
import type { DoneStory } from "./doneRecord.ts";
import type { NamedDoneRecord } from "./doneStories.ts";
import { heldOnPagePerKey } from "./pageReads.tsx";

export const doneRecordKey = ({ fileName, blob }: NamedDoneRecord) =>
  `${fileName} ${blob}`;

function storiesRead() {
  let read: ReadonlyMap<string, DoneStory> = new Map();
  const listeners = new Set<() => void>();
  return {
    snapshot: () => read,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // Keeps the stories just read, by their record keys.
    add: (stories: readonly (readonly [string, DoneStory])[]) => {
      if (stories.length === 0) return;
      read = new Map([...read, ...stories]);
      for (const listener of listeners) listener();
    },
  };
}

// The project's done stories read on this page.
export const useDoneStoriesRead = heldOnPagePerKey(() => storiesRead());

// The story `record` keeps, once anything on the page has read it.
export function useDoneStoryRead(
  sourceId: string,
  record: NamedDoneRecord | undefined,
): DoneStory | undefined {
  const read = useDoneStoriesRead(sourceId);
  const stories = useSyncExternalStore(read.subscribe, read.snapshot);
  return record === undefined ? undefined : stories.get(doneRecordKey(record));
}
