// In-process observation of origin for open revision streams on the local
// authenticated read boundary (`./authenticatedRead.ts`): while at least one
// stream is open for a catalog source and request-owner scope, this process
// settles one verified trunk check per pace (`../src/revisionCheckSchedule.ts`,
// lowered in tests through `./configuredLimit.ts`) through
// `./sharedVerifiedOriginTrunk.ts`, shared with the Board open and fresh read,
// and answers each stream through
// `./performedRevisionCheck.ts` in today's revision-check shape. One source
// and scope is `./sourceRevisionStream.ts`. Timers and observation waits are
// registered in the boundary's `tracked` lifetime so closing the boundary
// ends them; the last stream closing stops the observation. No daemon,
// database, or cross-process scheduler. A pending open's controller is
// tracked from admission so a page departure or boundary close during
// request-owner scope resolution releases that open before it joins. A
// stream that asks for review states gets them first
// (`./reviewStatesStream.ts`); one that asks for CI follow-ups is admitted
// without waiting for their snapshot.

import type { IncomingMessage, ServerResponse } from "node:http";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { CiFollowUpChanges } from "./ciFollowUpChanges.ts";
import { requestOwnerScope } from "./ghRead.ts";
import type { SubscribeMachineSessionRevision } from "./machineSessionRevisionDelivery.ts";
import type { RevisionStreamAsk } from "./requestedRevisionStream.ts";
import { traceRevisionObservation } from "./revisionObservationTrace.ts";
import {
  endRevisionStream,
  writeCiFollowUpsEvent,
} from "./revisionStreamEvents.ts";
import type { ReviewStateChanges } from "./reviewStateChanges.ts";
import { openReviewStates } from "./reviewStatesStream.ts";
import {
  SourceRevisionStream,
  type RevisionStreamReaders,
} from "./sourceRevisionStream.ts";

export {
  revisionStreamPaceMs,
  type RevisionStreamReaders,
} from "./sourceRevisionStream.ts";

type ObservationKey = string;

function observationKey(sourceId: string, scope: string | undefined): string {
  return JSON.stringify([sourceId, scope]);
}

export class RevisionStreamObservation {
  private readonly byKey = new Map<ObservationKey, SourceRevisionStream>();
  private unscoped = 0;
  private registryClosed = false;

  constructor(
    private readonly readers: RevisionStreamReaders,
    private readonly reviewChanges: ReviewStateChanges,
    private readonly subscribeSessions:
      SubscribeMachineSessionRevision | undefined,
    private readonly ciFollowUpChanges: CiFollowUpChanges,
  ) {}

  async open(
    source: PublishedSource,
    ask: RevisionStreamAsk,
    req: IncomingMessage,
    res: ServerResponse,
  ): Promise<void> {
    if (res.writableEnded || res.destroyed) return;
    const admission = new AbortController();
    this.readers.tracked.add(admission);
    const depart = () => {
      if (!admission.signal.aborted) admission.abort();
    };
    req.on("close", depart);
    res.on("close", depart);
    const scope = await requestOwnerScope();
    if (this.departed(admission, res)) return;
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    // Flush before any wait so a preview compression layer cannot hold the
    // first event for a full buffer.
    if (typeof res.flushHeaders === "function") res.flushHeaders();
    traceRevisionObservation(`stream opened at ${ask.at}`);
    if (ask.reviews)
      await openReviewStates(res, this.reviewChanges).catch(() => undefined);
    // The follow-up snapshot settles on its own; revision answers and
    // session notices do not wait for it, and its updates still follow it.
    if (ask.ciFollowUps) {
      void this.ciFollowUpChanges
        .subscribe(source, admission.signal, (cards) => {
          writeCiFollowUpsEvent(res, cards);
        })
        .catch(() => undefined);
    }
    if (this.departed(admission, res)) return;
    // An undefined scope shares nothing: each stream observes alone.
    const key =
      scope === undefined
        ? observationKey(source.id, `unscoped:${String(++this.unscoped)}`)
        : observationKey(source.id, scope);
    let observation = this.byKey.get(key);
    if (observation === undefined) {
      observation = new SourceRevisionStream(this.readers, source, () => {
        this.byKey.delete(key);
      });
      this.byKey.set(key, observation);
    }
    observation.open(ask, req, res, admission, this.subscribeSessions);
  }

  // Releases an open its page left, or the boundary closed, before it joined.
  private departed(admission: AbortController, res: ServerResponse): boolean {
    if (!admission.signal.aborted && !this.registryClosed) return false;
    this.readers.tracked.delete(admission);
    endRevisionStream(res);
    return true;
  }

  close(): void {
    this.registryClosed = true;
    for (const observation of [...this.byKey.values()]) {
      observation.close();
    }
    this.byKey.clear();
  }
}
