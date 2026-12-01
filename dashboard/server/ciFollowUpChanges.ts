// A server's open follow-up viewers. Reads for a project run in publication
// order, so the opening answer precedes announcements for that viewer.
import { isDeepStrictEqual } from "node:util";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import type { CiFollowUpAnswer } from "../src/ciFollowUp.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { followUpAnswer } from "./ciFollowUpBoundary.ts";
import { readFollowUps, type FollowUpLedger } from "./ciFollowUpStore.ts";
import type { FollowUpRefresh } from "./completedCiFollowUps.ts";
import { traceRevisionObservation } from "./revisionObservationTrace.ts";

type SendCards = (answer: CiFollowUpAnswer) => void;
type View = (sequence: number, answer: CiFollowUpAnswer) => Promise<void>;
type SavedLedger = {
  readonly sequence: number;
  readonly ledger: FollowUpLedger;
};

type Viewers = {
  readonly source: PublishedSource;
  readonly lifetime: AbortController;
  readonly send: Set<View>;
  saved?: SavedLedger;
  pending: Promise<void>;
};

export class CiFollowUpChanges {
  private readonly projects: Map<string, Viewers> = new Map();

  constructor(private readonly refresh: FollowUpRefresh) {}

  subscribe(
    source: PublishedSource,
    signal: AbortSignal,
    send: SendCards,
  ): Promise<void> {
    if (signal.aborted) return Promise.resolve();
    let viewers = this.projects.get(source.id);
    if (viewers === undefined) {
      viewers = {
        source,
        lifetime: new AbortController(),
        send: new Set(),
        pending: Promise.resolve(),
      };
      this.projects.set(source.id, viewers);
    }
    const group = viewers;
    let confirmed: CiFollowUpAnswer["cards"] | undefined;
    const deliver = (answer: CiFollowUpAnswer) => {
      if (signal.aborted || isDeepStrictEqual(confirmed, answer.cards)) return;
      try {
        send(answer);
        confirmed = answer.cards;
      } catch {
        traceRevisionObservation("stream could not write CI follow-up cards");
      }
    };
    const previouslySaved = group.saved;
    let openedAt = 0;
    const opening = (async () => {
      const read = await readFollowUps().catch(() => undefined);
      const saved = group.saved;
      openedAt = saved?.sequence ?? 0;
      if (read?.kind !== "document") return;
      // If a local write overlapped the opening read, its captured ledger
      // settles the snapshot at the same sequence that gates queued events.
      const ledger = saved === previouslySaved ? read.document : saved?.ledger;
      if (ledger === undefined) return;
      const answer = await this.cards(source, ledger, signal);
      if (answer !== undefined) deliver(answer);
    })();
    const view: View = (sequence, answer) =>
      opening.then(() => {
        if (sequence > openedAt) deliver(answer);
      });
    group.send.add(view);
    signal.addEventListener(
      "abort",
      () => {
        group.send.delete(view);
        if (group.send.size === 0) {
          group.lifetime.abort();
          this.projects.delete(source.id);
        }
      },
      { once: true },
    );
    return opening;
  }

  announce(project: string, recorded: FollowUpLedger): Promise<void> {
    const viewers = this.projects.get(project);
    if (viewers === undefined) return Promise.resolve();
    const sequence = (viewers.saved?.sequence ?? 0) + 1;
    viewers.saved = { sequence, ledger: recorded };
    const recipients = [...viewers.send];
    viewers.pending = viewers.pending.then(async () => {
      const answer = await this.cards(
        viewers.source,
        recorded,
        viewers.lifetime.signal,
      );
      if (answer !== undefined)
        await Promise.all(recipients.map((send) => send(sequence, answer)));
    });
    return viewers.pending;
  }

  private async cards(
    source: PublishedSource,
    ledger: FollowUpLedger,
    lifetime: AbortSignal,
  ): Promise<CiFollowUpAnswer | undefined> {
    if (lifetime.aborted) return undefined;
    const signal = AbortSignal.any([
      lifetime,
      AbortSignal.timeout(readWaitLimitMs),
    ]);
    // Keep confirmed cards when the published completions cannot be read.
    const answer = await followUpAnswer(
      source,
      ledger,
      this.refresh,
      signal,
    ).catch(() => undefined);
    return signal.aborted ? undefined : answer;
  }
}
