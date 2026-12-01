// Retained evidence only: browsing never acquires CI.
import type { IncomingMessage } from "node:http";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { CiFollowUpAnswer } from "../src/ciFollowUp.ts";
import { configuredProject } from "./projectConfiguration.ts";
import { readFollowUps, type FollowUpLedger } from "./ciFollowUpStore.ts";
import { historyWallTimeMs } from "../src/landedCiHistory.ts";
import { RefusedRequest } from "./localOrigin.ts";
import {
  completedFollowUps,
  type FollowUpRefresh,
} from "./completedCiFollowUps.ts";
import { retainedFollowUpOf } from "./ciFollowUpReading.ts";

export async function followUpAnswer(
  source: PublishedSource,
  ledger: FollowUpLedger,
  refresh: FollowUpRefresh,
  signal: AbortSignal,
): Promise<CiFollowUpAnswer> {
  const { publishedRevision, landings } = await completedFollowUps(
    source,
    ledger,
    refresh,
    signal,
  );
  return {
    ...(publishedRevision === undefined ? {} : { publishedRevision }),
    cards: landings.flatMap((landing) => {
      const request = landing.request;
      const evidence = request ?? landing.assessment;
      const originalMs = historyWallTimeMs(
        evidence?.original.startedAt,
        evidence?.original.completedAt,
      );
      const averageMs = evidence?.reference.averageMs;
      if (
        landing.project !== source.id ||
        evidence === undefined ||
        originalMs === undefined ||
        averageMs === undefined ||
        averageMs <= 0
      )
        return [];
      const repeatMs = historyWallTimeMs(
        request?.outcome.repeat?.startedAt,
        request?.outcome.repeat?.completedAt,
      );
      return [
        {
          revision: landing.revision,
          ...(landing.identity === undefined
            ? {}
            : { identity: landing.identity }),
          originalMs,
          averageMs,
          kind: request?.outcome.kind ?? "unverified",
          explanation:
            request?.outcome.explanation ??
            landing.assessment?.explanation ??
            "Automatic repeat is unverified",
          reviewable: request !== undefined,
          ...(repeatMs === undefined ? {} : { repeatMs }),
        },
      ];
    }),
  };
}

export async function answerCiFollowUp(
  req: IncomingMessage,
  refresh: FollowUpRefresh,
  signal: AbortSignal,
) {
  const params = new URL(req.url ?? "", "http://local").searchParams;
  const project = params.get("id");
  if (project === null)
    throw new RefusedRequest(400, "The follow-up request names one project.");
  if (req.method !== "GET")
    throw new RefusedRequest(405, "Only GET is accepted.");
  const identity = params.get("identity"),
    revision = params.get("revision");
  const source = configuredProject(project);
  if (identity === null && revision === null) {
    if (source === undefined)
      throw new RefusedRequest(404, "The project is not configured.");
    const read = await readFollowUps();
    if (read.kind !== "document")
      throw new RefusedRequest(
        503,
        "Automatic CI follow-up is blocked: allowance evidence is unreadable. The original bytes are preserved.",
      );
    return followUpAnswer(source, read.document, refresh, signal);
  }
  const read = await readFollowUps();
  if (source === undefined || read.kind !== "document")
    throw new RefusedRequest(
      503,
      "Retained follow-up evidence is unavailable.",
    );
  const completed =
    identity === null || revision === null
      ? undefined
      : await completedFollowUps(source, read.document, refresh, signal, {
          identity,
          revision,
        });
  const landing = completed?.landings[0];
  const reading =
    landing === undefined ? undefined : retainedFollowUpOf(landing);
  if (reading === undefined)
    throw new RefusedRequest(
      404,
      "No retained follow-up names this published Done landing.",
    );
  return reading;
}
