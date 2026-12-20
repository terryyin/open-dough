// Local authenticated read boundary for Vite: every catalog source's ref is
// resolved, and its backlog (or one reachability-checked canonical/plan path)
// read, through the launching person's local `gh` authentication. A request
// may instead name an already resolved revision to read that revision's
// backlog, ask only whether the ref still names the revision shown and which
// heads the story branches recorded there name now, read
// the agent profiles its directory listing names beside the backlog, or the
// done catalog published there and the done records it lists
// (`./doneCatalogRead.ts`), the Intent locations configured in the project
// settings (`./intentLocationsRead.ts`), the Test Optimization Candidates
// record (`./intentCandidatesRead.ts`), ask when one reachable record was
// last committed there, or which commit added a listed profile, when, and who
// committed it (`./localProfileAddition.ts`), or resolve the story branch a Taken
// entry's profile records there and read that entry's plan, or its last
// commit, at the head found, or ask whether it contains a launch's accepted
// publication (`./containmentRead.ts`).
// Request refusal: `./localOrigin.ts`; which read a request asks for:
// `./requestedRead.ts`; performing it: `./performedRead.ts`, on a story
// branch `./performedBranchRead.ts`, and what it comes to `./readOutcome.ts`;
// gh calls include `./ghCommit.ts` via `./ghRead.ts`; path
// reachability: `./reachablePaths.ts`, `./recordsBesideBacklog.ts`, and
// `./branchReachability.ts`; pinned-text memo: `./pinnedTexts.ts`; revision
// checks: `./performedRevisionCheck.ts` and `./originTrunkConfirmation.ts`;
// resolved branch heads: `./branchHeads.ts`; one request's wait for its `gh`
// answers: `./trackedGh.ts`; failure wording and any directed wait:
// `./readFailureMessage.ts`; bounded local failure history:
// `./readDiagnostics.ts`, kept across processes in `./incidentRecord.ts`;
// where an answer's time went, in its `Server-Timing` header:
// `./readTiming.ts`. Beside it, a second path serves
// the GitHub avatar of the human credited for one listed profile
// (`./avatarRead.ts`, images kept by `./avatarImages.ts`), and a third
// inspects recent failed upstream reads without asking GitHub.
// Node-only; never returns credentials, raw stderr, or an arbitrary path or
// image proxy.

import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect } from "vite";
import type { BoundaryCleanup, BoundaryMiddlewares } from "./localBoundary.ts";
import { admittedAuthenticatedRead } from "./admittedAuthenticatedRead.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { CiFollowUpChanges } from "./ciFollowUpChanges.ts";
import { ReviewStateChanges } from "./reviewStateChanges.ts";
import { BranchHeads } from "./branchHeads.ts";
import { AvatarImages } from "./avatarImages.ts";
import { performAvatarRead, type AvatarOutcome } from "./avatarRead.ts";
import { perform, type Boundary } from "./performedRead.ts";
import {
  diagnosticsForSource,
  type DiagnosticOutcome,
} from "./readDiagnostics.ts";
import type { Outcome } from "./readOutcome.ts";
import { BoardTransfers } from "./boardTransfer.ts";
import { boardBase } from "../src/boardTransfer.ts";
import { encodedJson, gzipJson } from "./jsonEncoding.ts";
import { withReadTiming } from "./readTiming.ts";
import { parseRequestedRead } from "./requestedRead.ts";
import { parseRequestedRevisionStream } from "./requestedRevisionStream.ts";
import { RevisionStreamObservation } from "./revisionStreamObservation.ts";
import type { SubscribeMachineSessionRevision } from "./machineSessionRevisionDelivery.ts";
import { disconnectGh } from "./ghRead.ts";
// The endpoint paths, shared with the browser.
import {
  authenticatedAvatarEndpoint,
  authenticatedReadDiagnosticsEndpoint,
  authenticatedReadEndpoint,
} from "../src/authenticatedReadRules.ts";

async function answer(
  req: IncomingMessage,
  boundary: Boundary,
  url: URL,
): Promise<Outcome | AvatarOutcome | DiagnosticOutcome> {
  const source = admittedAuthenticatedRead(req, url.searchParams);
  if ("kind" in source) {
    return source;
  }
  if (url.pathname === authenticatedReadDiagnosticsEndpoint) {
    // Local inspection only: never asks GitHub.
    return { kind: "diagnostics", ...(await diagnosticsForSource(source.id)) };
  }
  if (url.pathname === authenticatedAvatarEndpoint) {
    return performAvatarRead(req, boundary, source, url.searchParams);
  }
  const read = parseRequestedRead(url.searchParams);
  return read.kind === "refused" ? read : perform(req, boundary, source, read);
}

// Keep short acknowledgments and revision checks off the compression pool.
const minimumGzipBytes = 1024;

async function respond(
  req: IncomingMessage,
  res: ServerResponse,
  outcome: Outcome | AvatarOutcome | DiagnosticOutcome,
  serverTiming: string,
  transfer?: { board: BoardTransfers; params: URLSearchParams },
): Promise<void> {
  // Disconnect is a cancellation trigger; a closed response has no audience.
  const disconnected = () => res.writableEnded || res.destroyed;
  if (disconnected()) return;
  // Never cache: answers may differ per invocation and must not linger. An
  // avatar is kept by this process instead.
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
    "Server-Timing": serverTiming,
  };
  if (outcome.kind === "image") {
    res.writeHead(200, {
      ...headers,
      "Content-Type": outcome.image.contentType,
      "X-Content-Type-Options": "nosniff",
    });
    res.end(outcome.image.bytes);
    return;
  }
  if (outcome.kind === "diagnostics") {
    res.writeHead(200, headers);
    res.end(
      JSON.stringify({ failures: outcome.failures, record: outcome.record }),
    );
    return;
  }
  if (outcome.kind === "answered") {
    const result = transfer?.board.transfer(
      transfer.params,
      req.headers[boardBase],
      outcome.answer,
    );
    const serialized = JSON.stringify(result?.body ?? outcome.answer);
    const encoded = await encodedJson(
      req.headers["accept-encoding"],
      serialized,
      Buffer.byteLength(serialized) >= minimumGzipBytes
        ? () => gzipJson(serialized)
        : undefined,
    );
    if (disconnected()) return;
    res.writeHead(200, { ...headers, ...result?.headers, ...encoded.headers });
    res.end(encoded.body);
    return;
  }
  res.writeHead(outcome.kind === "refused" ? outcome.status : 502, headers);
  // An undefined directed wait or recovery eligibility is left out of the
  // JSON answer altogether; the browser validates either as typed data.
  res.end(
    JSON.stringify({
      error: outcome.message,
      retryAfterSeconds:
        outcome.kind === "failed" ? outcome.retryAfterSeconds : undefined,
      recovery: outcome.kind === "failed" ? outcome.recovery : undefined,
    }),
  );
}

// Mounted identically by both Vite launch modes. Requests outside these
// endpoints' exact paths are passed on untouched; only a request that names
// one is ever inspected, let alone answered. The project refresh is the
// server's own (`./projectRefresh.ts`), shared with the launch boundary,
// and so are its review state changes, saved by the project configuration.
export function installAuthenticatedReadMiddleware(
  middlewares: BoundaryMiddlewares,
  refresh: ProjectRefresh,
  reviewChanges = new ReviewStateChanges(),
  subscribeSessions?: SubscribeMachineSessionRevision,
  ciFollowUpChanges = new CiFollowUpChanges(refresh),
): BoundaryCleanup {
  const board = new BoardTransfers();
  const tracked = new Set<AbortController>();
  const boundary: Boundary = {
    tracked,
    pinned: refresh.pinned,
    trunks: refresh.trunks,
    refresh,
    branches: new BranchHeads(),
    avatars: new AvatarImages(),
  };
  const streams = new RevisionStreamObservation(
    boundary,
    reviewChanges,
    subscribeSessions,
    ciFollowUpChanges,
  );
  let closed = false;
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(req.url ?? "", "http://placeholder");
    if (
      url.pathname !== authenticatedReadEndpoint &&
      url.pathname !== authenticatedAvatarEndpoint &&
      url.pathname !== authenticatedReadDiagnosticsEndpoint
    ) {
      next();
      return;
    }
    if (closed) {
      void respond(
        req,
        res,
        { kind: "refused", status: 503, message: "This dashboard is closing." },
        "",
      );
      return;
    }
    if (url.pathname === authenticatedReadEndpoint) {
      const stream = parseRequestedRevisionStream(url.searchParams);
      if (stream !== undefined) {
        const source = admittedAuthenticatedRead(req, url.searchParams);
        if ("kind" in source) {
          void respond(req, res, source, "");
          return;
        }
        if ("kind" in stream) {
          void respond(req, res, stream, "");
          return;
        }
        void streams.open(source, stream, req, res);
        return;
      }
    }
    void withReadTiming(() => answer(req, boundary, url)).then(
      ({ outcome, serverTiming }) =>
        respond(req, res, outcome, serverTiming, {
          board,
          params: url.searchParams,
        }),
    );
  };
  middlewares.use(handler);
  return () => {
    if (closed) return;
    closed = true;
    disconnectGh();
    streams.close();
    for (const controller of boundary.tracked) {
      controller.abort();
    }
    boundary.tracked.clear();
    return boundary.branches.close();
  };
}
