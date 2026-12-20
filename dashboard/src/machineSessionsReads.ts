// The browser's GET of the machine's sessions from the local launch boundary
// (`../server/launchBoundary.ts`), naming the revision it holds, if any
// (`./machineSessionsRevision.ts`), or asking for one session or attempt.
// Each answer crosses a process boundary and is checked as external input.

import type { z } from "zod";
import { sessionKey, type SessionReference } from "./sessionReference.ts";
import { agentLaunchEndpoint, type MachineAnswer } from "./agentLaunch.ts";
import { snapshotOverviewReader } from "./machineOverviewSnapshot.ts";
import { sessionHistoryQuery, type SessionHistory } from "./sessionHistory.ts";
import {
  retainedSessionReadSchema,
  retainedSessionScope,
  retainedAttemptReadSchema,
  sessionsAttemptAudience,
  sessionsAttemptParameter,
  sessionsAudienceParameter,
  sessionsChangesHeader,
  sessionsFreshHeader,
  sessionsRevisionHeader,
  type MachineSessionsRead,
  type RetainedAttemptRead,
  type RetainedSessionRead,
} from "./machineSessionsRevision.ts";

export type MachineSessionsReadOptions = {
  // The read must be answered by an observation begun after it arrived
  // (`./machineSessionsRevision.ts` `sessionsFreshHeader`).
  readonly fresh?: boolean;
  // The Done history the answer carries beside the open sessions; without it,
  // every Done session.
  readonly history?: SessionHistory;
};

// The machine's sessions: the launch records this machine keeps for every
// project, each naming its project, oldest first within it, with its
// session's current state, and whether the server can alert, or undefined
// when no trustworthy answer came.
export async function readMachineSessions(
  signal?: AbortSignal,
): Promise<MachineAnswer | undefined> {
  const answer = await readMachineSessionsSince(undefined, signal);
  return answer === undefined || "unchanged" in answer ? undefined : answer;
}

const overviewSnapshot = snapshotOverviewReader();

// The machine's sessions as `readMachineSessions` reads them, with the
// revision a full answer reports, or only that `held`, the revision of the
// asker's latest full answer, still stands. A held revision the reader's
// own last full answer names is sent as a base for the overview's changes.
// `options.fresh` names the ask for an observation begun after it arrived;
// ordinary polls omit it.
export async function readMachineSessionsSince(
  held: string | undefined,
  signal?: AbortSignal,
  options?: MachineSessionsReadOptions,
): Promise<MachineSessionsRead | undefined> {
  const fresh = options?.fresh === true;
  const query =
    options?.history === undefined
      ? ""
      : sessionHistoryQuery(options.history).toString();
  const url =
    query === "" ? agentLaunchEndpoint : `${agentLaunchEndpoint}?${query}`;
  return overviewSnapshot({ revision: held, url }, (revision, capable) =>
    readJson(url, signal, { held: revision, fresh, capable }),
  );
}

export async function readRetainedAttempt(
  attemptId: string,
  signal: AbortSignal,
): Promise<RetainedAttemptRead | undefined> {
  const query = new URLSearchParams({
    [sessionsAudienceParameter]: sessionsAttemptAudience,
    [sessionsAttemptParameter]: attemptId,
  });
  const answer = await readScoped(
    `${agentLaunchEndpoint}?${query.toString()}`,
    retainedAttemptReadSchema,
    signal,
  );
  if (answer?.kind === "found" && answer.attempt.id !== attemptId)
    return undefined;
  return answer;
}

export async function readRetainedSession(
  session: SessionReference,
  signal: AbortSignal,
): Promise<RetainedSessionRead | undefined> {
  const query = new URLSearchParams({
    [sessionsAudienceParameter]: retainedSessionScope.audience,
    [retainedSessionScope.host]: session.host,
    [retainedSessionScope.session]: session.sessionId,
  });
  const answer = await readScoped(
    `${agentLaunchEndpoint}?${query.toString()}`,
    retainedSessionReadSchema,
    signal,
  );
  if (
    answer?.kind === "found" &&
    sessionKey(answer.record.session) !== sessionKey(session)
  )
    return undefined;
  return answer;
}

async function readScoped<Answer>(
  url: string,
  schema: z.ZodType<Answer>,
  signal: AbortSignal,
): Promise<Answer | undefined> {
  const answer = schema.safeParse(await readJson(url, signal));
  return answer.success ? answer.data : undefined;
}

// What an overview read names beside its URL
// (`./machineSessionsRevision.ts`): the revision it holds, whether it must be
// freshly observed, and whether a changes answer is welcome.
type OverviewAsk = {
  readonly held?: string | undefined;
  readonly fresh?: boolean;
  readonly capable?: boolean;
};

async function readJson(
  url: string,
  signal: AbortSignal | undefined,
  ask: OverviewAsk = {},
): Promise<unknown> {
  try {
    const headers: Record<string, string> = {};
    if (ask.held !== undefined) headers[sessionsRevisionHeader] = ask.held;
    if (ask.capable === true) headers[sessionsChangesHeader] = "1";
    if (ask.fresh === true) headers[sessionsFreshHeader] = "1";
    const response = await fetch(url, {
      signal: signal ?? null,
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    });
    if (!response.ok) return undefined;
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}
