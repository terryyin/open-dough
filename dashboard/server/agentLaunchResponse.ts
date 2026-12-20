// JSON responses from the local launch boundary, including refused requests.
// A full shared answer (`./machineSessionObservation.ts`) is negotiated: a
// caller accepting gzip under HTTP Semantics §12.5.3 receives it gzip-encoded,
// from bytes encoded at most once per revision and shared by every viewer
// (`SharedGzip`); any other caller, one sending no `Accept-Encoding` or
// refusing gzip with `q=0` among them, receives the same JSON unencoded.
// Either varies by `Accept-Encoding`. Every other answer, an unchanged one
// among them, is sent as JSON unencoded, and none is stored by the browser.
import type { AutomaticStartMessagesAnswer } from "../src/automaticStartMessage.ts";
import type { IncomingMessage, ServerResponse } from "node:http";
import { encodedJson, gzipJson } from "./jsonEncoding.ts";
import type {
  Acceptance,
  ChangedAnswer,
  LaunchWithState,
  ReconciledAnswer,
  VerifiedAnswer,
} from "../src/agentLaunch.ts";
import type { DeleteRecordAnswer } from "../src/deleteRecord.ts";
import type { RunningCursorSessions } from "../src/cursorRunnerSessions.ts";
import type { RecoverSessionAnswer } from "../src/sessionRecovery.ts";
import type { FinalReportRead } from "../src/finalReportContract.ts";
import type {
  ReviewedFileDiff,
  ReviewedFileText,
  StoryReview,
} from "../src/storyReviewContract.ts";
import type { StoryReviewResult } from "../src/storyReviewResult.ts";
import type { LaunchHostOptions } from "../src/launchHostOptions.ts";

import type { submitCompletion } from "./completionReporting.ts";
import type { submitSessionBranchEntry } from "./sessionBranchEntry.ts";

import type { LandingReceipt } from "../src/launchLanding.ts";

export type AgentLaunchAnswer =
  | { readonly status: number; readonly body: { readonly path: string } }
  | { readonly status: number; readonly body: { readonly drained: true } }
  | { readonly status: number; readonly body: LandingReceipt }
  | {
      readonly status: number;
      readonly body: Awaited<ReturnType<typeof submitSessionBranchEntry>>;
    }
  | {
      readonly status: number;
      readonly body: Awaited<ReturnType<typeof submitCompletion>>;
    }
  | { readonly status: number; readonly body: LaunchHostOptions }
  | { readonly status: number; readonly body: FinalReportRead }
  | { readonly status: number; readonly body: StoryReview }
  | { readonly status: number; readonly body: ReviewedFileDiff }
  | { readonly status: number; readonly body: ReviewedFileText }
  | { readonly status: number; readonly body: StoryReviewResult }
  | { readonly status: number; readonly body: RunningCursorSessions }
  | { readonly status: number; readonly body: AutomaticStartMessagesAnswer }
  | { readonly status: number; readonly body: Acceptance }
  | { readonly status: number; readonly body: ChangedAnswer }
  | { readonly status: number; readonly body: ReconciledAnswer }
  | { readonly status: number; readonly body: VerifiedAnswer }
  // An answer serialized once and shared (`./machineSessionObservation.ts`),
  // with its shared gzip encoding when it has one.
  | ({ readonly status: number } & SharedAnswer)
  | { readonly status: number; readonly body: { record: LaunchWithState } }
  | { readonly status: number; readonly body: DeleteRecordAnswer }
  | { readonly status: number; readonly body: RecoverSessionAnswer }
  | { readonly status: number; readonly body: { error: string } };

// A serialized answer, and, for a full one, its encoding shared by viewers.
export type SharedAnswer = {
  readonly serialized: string;
  readonly gzipped?: () => Promise<Buffer>;
};

// The gzip encoding of one audience's answer, encoded asynchronously at most
// once per revision and shared by every viewer asking for that revision. It
// keeps only the latest revision's; a failed encoding is tried again by the
// next viewer.
export class SharedGzip {
  private latest:
    | { readonly revision: string; readonly encoded: Promise<Buffer> }
    | undefined;

  // The encoding of `serialized`, the answer under `revision`, on first need.
  of(revision: string, serialized: () => string): () => Promise<Buffer> {
    return () => {
      if (this.latest?.revision === revision) return this.latest.encoded;
      const latest = { revision, encoded: gzipJson(serialized()) };
      this.latest = latest;
      latest.encoded.catch(() => {
        if (this.latest === latest) this.latest = undefined;
      });
      return latest.encoded;
    };
  }
}

// The status, headers and bytes sent for `answer` to a caller sending
// `acceptEncoding` as its `Accept-Encoding` field value.
export type LaunchResponse = {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: Buffer;
};

export async function launchResponse(
  acceptEncoding: string | undefined,
  answer: AgentLaunchAnswer,
): Promise<LaunchResponse> {
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  };
  if (!("serialized" in answer))
    return {
      status: answer.status,
      headers,
      body: Buffer.from(JSON.stringify(answer.body)),
    };
  const encoded = await encodedJson(
    acceptEncoding,
    answer.serialized,
    answer.gzipped,
  );
  return {
    status: answer.status,
    headers: { ...headers, ...encoded.headers },
    body: encoded.body,
  };
}

export async function respondToLaunch(
  req: IncomingMessage,
  res: ServerResponse,
  answer: AgentLaunchAnswer,
): Promise<void> {
  const { status, headers, body } = await launchResponse(
    req.headers["accept-encoding"],
    answer,
  );
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(status, headers);
  res.end(body);
}
