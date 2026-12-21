// A project's published sessions as a case holds, fails or changes the reads
// of them, with each read's revision and how many stories it named.
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import type { PublishedSessionRecord } from "../../src/publishedSessionRecord.ts";
import { listingPublishedSessions } from "../../test-support/component-mount/listingPublishedSessions.ts";

type List = PublishedObservationReadSource["listPublishedSessions"];

export function publishedListing(first: readonly PublishedSessionRecord[]) {
  let records = first;
  let gate: Promise<Error | undefined> = Promise.resolve(undefined);
  const asks: { revision: string; names: number }[] = [];
  const list: List = async (...asked) => {
    const [, revision, stories] = asked;
    asks.push({ revision, names: stories.size });
    const failure = await gate;
    if (failure !== undefined) throw failure;
    return listingPublishedSessions(records)(...asked);
  };
  return {
    list,
    asks,
    // What every later read answers from.
    publish: (next: readonly PublishedSessionRecord[]) => {
      records = next;
    },
    // Holds the reads asked from now on until the answered call, which fails
    // them when given why; a later read is answered.
    hold: () => {
      let settle: (failure?: Error) => void = () => undefined;
      gate = new Promise((resolve) => {
        settle = resolve;
      });
      return (failure?: Error) => {
        gate = Promise.resolve(undefined);
        settle(failure);
      };
    },
  };
}
