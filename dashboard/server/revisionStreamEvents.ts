// One revision-stream SSE frame on an open response: today's revision-check
// answer or failure shape as a `data:` event, a named event for a channel
// carried by the stream, or ending the response.

import type { ServerResponse } from "node:http";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { ciFollowUpsEvent, type CiFollowUpAnswer } from "../src/ciFollowUp.ts";
import { machineSessionsRevisionEvent } from "../src/machineSessionsRevision.ts";
import {
  storyReviewStatesEvent,
  type StoryReviewStatesEvent,
} from "../src/storyReviewState.ts";
import type { Outcome } from "./readOutcome.ts";
import { traceRevisionObservation } from "./revisionObservationTrace.ts";

export function writeRevisionStreamEvent(
  res: ServerResponse,
  outcome: Outcome,
): void {
  if (res.writableEnded || res.destroyed) return;
  const body =
    outcome.kind === "answered"
      ? JSON.stringify(outcome.answer)
      : JSON.stringify({
          error: outcome.message,
          retryAfterSeconds:
            outcome.kind === "failed" ? outcome.retryAfterSeconds : undefined,
          recovery: outcome.kind === "failed" ? outcome.recovery : undefined,
        });
  traceRevisionObservation(`stream event ${body}`);
  res.write(`data: ${body}\n\n`);
}

function writeNamedEvent(
  res: ServerResponse,
  event: string,
  payload: unknown,
): void {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

export function writeReviewStatesEvent(
  res: ServerResponse,
  event: StoryReviewStatesEvent,
): void {
  writeNamedEvent(res, storyReviewStatesEvent, event);
}

export function writeCiFollowUpsEvent(
  res: ServerResponse,
  answer: CiFollowUpAnswer,
): void {
  writeNamedEvent(res, ciFollowUpsEvent, answer);
}

export function endRevisionStream(res: ServerResponse): void {
  if (!res.writableEnded && !res.destroyed) {
    traceRevisionObservation("stream ended");
    res.end();
  }
}

export function writeMachineSessionRevision(
  res: ServerResponse,
  revision: string,
): void {
  writeNamedEvent(res, machineSessionsRevisionEvent, { revision });
}

export function unansweredRevisionObservation(reading: string): Outcome {
  return {
    kind: "failed",
    message: `The revision observation for ${reading} was not settled within ${String(readWaitLimitMs / 1000)} seconds.`,
    retryAfterSeconds: undefined,
    recovery: undefined,
  };
}
