// The published sessions of the stories the page's mounted views show, read
// on demand at the shown snapshot's revision. Each view states the stories it
// needs (`./sessionHistoryNeeds.ts`), and one read names them all. A newer
// revision, or a story no read has named, asks again for the stories needed
// then; needing fewer asks nothing. The last answer stays until the next one.
// A failed read at a newer revision leaves none shown, and is asked again with
// the next snapshot read, or when the rate limit that withheld it ends.

import type { SessionHistory } from "./sessionHistory.ts";
import { holdsHistory, sessionHistoryNeeds } from "./sessionHistoryNeeds.ts";
import type { PublishedObservationReadSource } from "./publishedObservationReadSource.ts";
import { readPublishedSessions } from "./publishedSessions.ts";
import type { PublishedSessionRecord } from "./publishedSessionRecord.ts";
import { sameSnapshot, type PublishedWork } from "./publishedWork.ts";
import { withinReadWait, type UnavailableGap } from "./readWaitBound.ts";

type Snapshot = Pick<PublishedWork, "source" | "revision" | "retrievedAt">;

type Asked = {
  readonly snapshot: Snapshot;
  // The stories the read names.
  readonly history: SessionHistory;
};

export type KnownPublishedSessions = {
  readonly held:
    | (Asked & { readonly sessions: readonly PublishedSessionRecord[] })
    | undefined;
  // The latest read, while it is one that failed.
  readonly failed: (Asked & { readonly gap: UnavailableGap }) | undefined;
};

export function shownPublishedSessions(
  list: PublishedObservationReadSource["listPublishedSessions"],
) {
  const needs = sessionHistoryNeeds();
  let shown: Snapshot | undefined;
  let limitOver = true;
  let known: KnownPublishedSessions = { held: undefined, failed: undefined };
  let asking: (Asked & { readonly abandon: AbortController }) | undefined;
  let onKnown: (() => void) | undefined;

  const abandon = () => {
    asking?.abandon.abort();
    asking = undefined;
  };

  const read = async (asked: Asked, abandoned: AbortSignal) => {
    const { source, revision } = asked.snapshot;
    const answer = await withinReadWait(abandoned, (untilEither, bound) =>
      readPublishedSessions(
        (signal) => list(source, revision, asked.history.keys, signal),
        untilEither,
        bound,
      ),
    );
    if (abandoned.aborted) return;
    asking = undefined;
    const { held } = known;
    known =
      answer.status === "listed"
        ? { held: { ...asked, sessions: answer.sessions }, failed: undefined }
        : {
            held:
              held !== undefined && sameSnapshot(held.snapshot, asked.snapshot)
                ? held
                : undefined,
            failed: { ...asked, gap: answer },
          };
    onKnown?.();
  };

  const askWhatIsMissing = () => {
    const snapshot = shown;
    if (
      asking !== undefined &&
      (!snapshot || !sameSnapshot(asking.snapshot, snapshot))
    )
      abandon();
    const history = needs.collected();
    if (snapshot === undefined || history.keys.size === 0) return;
    const answers = (asked: Asked | undefined) =>
      asked !== undefined &&
      sameSnapshot(asked.snapshot, snapshot) &&
      holdsHistory(asked.history, history);
    const { held, failed } = known;
    const failureStands =
      failed?.snapshot.retrievedAt === snapshot.retrievedAt &&
      (failed.gap.resumesAt === undefined || !limitOver);
    if (answers(asking) || answers(held)) return;
    if (failureStands && answers(failed)) return;
    abandon();
    const asked = { snapshot, history };
    const controller = new AbortController();
    asking = { ...asked, abandon: controller };
    void read(asked, controller.signal);
  };

  return {
    state: needs.state,
    known: () => known,
    // Follows the page's needs, telling `listener` of each answer.
    follow: (listener: () => void) => {
      onKnown = listener;
      const unheard = needs.listen(askWhatIsMissing);
      return () => {
        onKnown = undefined;
        unheard();
        abandon();
      };
    },
    // The snapshot the page shows, and whether a rate limit that withheld a
    // read is over on a page someone sees.
    show: (snapshot: Snapshot | undefined, over: boolean) => {
      shown = snapshot;
      limitOver = over;
      askWhatIsMissing();
    },
  };
}
