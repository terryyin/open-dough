// A project's published session records as the boundary lists them: each read
// answers only the stories it names.
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import type { PublishedSessionRecord } from "../../src/publishedSessionRecord.ts";
import { storyHistoryKey } from "../../src/sessionHistory.ts";

export const listingPublishedSessions =
  (
    records: readonly PublishedSessionRecord[] = [],
  ): PublishedObservationReadSource["listPublishedSessions"] =>
  (...[source, , stories]) =>
    Promise.resolve(
      records.filter(
        ({ story }) =>
          story !== undefined && stories.has(storyHistoryKey(source.id, story)),
      ),
    );
