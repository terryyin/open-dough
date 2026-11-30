// Holds every revision stream slot for the case, so a mounted Board delivers
// revision answers through recurring checks, and holds each check it asks
// until the case answers it.
import { expect, onTestFinished } from "vitest";
import type { PublishedObservationReadSource } from "../../src/publishedObservationReadSource.ts";
import type { RevisionCheck } from "../../src/revisionCheckRead.ts";
import {
  navigationNextHopProtocol,
  revisionStreamSlotCap,
  revisionStreamSlotLockNames,
} from "../../src/revisionStreamSlot.ts";

export async function occupyRevisionStreamSlots() {
  const cap = revisionStreamSlotCap(navigationNextHopProtocol());
  expect(cap).toBe(2);
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  onTestFinished(release);
  await Promise.all(
    revisionStreamSlotLockNames(cap).map(
      (name) =>
        new Promise<void>((ready, reject) => {
          void navigator.locks
            .request(name, { ifAvailable: true }, async (lock) => {
              if (lock === null)
                throw new Error(
                  `Revision stream slot ${name} was already occupied.`,
                );
              ready();
              await held;
            })
            .catch(reject);
        }),
    ),
  );
}

// Each check the Board asks waits until `answer(index)` gives it `check`; the
// case's end answers any still waiting.
export function holdRevisionChecks(check: RevisionCheck) {
  const replies: (() => void)[] = [];
  onTestFinished(() => {
    for (const reply of replies) reply();
  });
  const revisionCheck: PublishedObservationReadSource["checkRevision"] = () =>
    new Promise<RevisionCheck>((resolve) => {
      replies.push(() => {
        resolve(check);
      });
    });
  return {
    revisionCheck,
    asked: () => replies.length,
    answer(index: number) {
      const reply = replies[index];
      if (reply === undefined)
        throw new Error(`Revision check ${index + 1} is not waiting.`);
      reply();
    },
  };
}
