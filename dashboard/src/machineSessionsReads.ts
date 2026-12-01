// The browser's GET of the machine's sessions from the local launch boundary
// (`../server/launchBoundary.ts`), naming the revision it holds, if any
// (`./machineSessionsRevision.ts`), or asking for one session or attempt.
// Each answer crosses a process boundary and is checked as external input.

import type { z } from "zod";
import { sessionKey, type SessionReference } from "./sessionReference.ts";
import { agentLaunchEndpoint, type MachineAnswer } from "./agentLaunch.ts";
import {
  machineSessionsReadSchema,
  retainedSessionReadSchema,
  retainedSessionScope,
  retainedAttemptReadSchema,
  sessionsAttemptAudience,
  sessionsAttemptParameter,
  sessionsAudienceParameter,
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

// The machine's sessions as `readMachineSessions` reads them, with the
// revision a full answer reports, or only that `held`, the revision of the
// asker's latest full answer, still stands. `options.fresh` names the ask
// for an observation begun after it arrived; ordinary polls omit it.
export async function readMachineSessionsSince(
  held: string | undefined,
  signal?: AbortSignal,
  options?: MachineSessionsReadOptions,
): Promise<MachineSessionsRead | undefined> {
  return readSince(
    agentLaunchEndpoint,
    machineSessionsReadSchema,
    held,
    signal,
    options?.fresh === true,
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
  const answer = await readSince(
    `${agentLaunchEndpoint}?${query.toString()}`,
    retainedAttemptReadSchema,
    undefined,
    signal,
    false,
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
  const answer = await readSince(
    `${agentLaunchEndpoint}?${query.toString()}`,
    retainedSessionReadSchema,
    undefined,
    signal,
    false,
  );
  if (
    answer?.kind === "found" &&
    sessionKey(answer.record.session) !== sessionKey(session)
  )
    return undefined;
  return answer;
}

async function readSince<Answer>(
  url: string,
  schema: z.ZodType<Answer>,
  held: string | undefined,
  signal: AbortSignal | undefined,
  fresh: boolean,
): Promise<Answer | undefined> {
  try {
    const headers: Record<string, string> = {};
    if (held !== undefined) headers[sessionsRevisionHeader] = held;
    if (fresh) headers[sessionsFreshHeader] = "1";
    const response = await fetch(url, {
      signal: signal ?? null,
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    });
    if (!response.ok) return undefined;
    const answer = schema.safeParse(await response.json());
    return answer.success ? answer.data : undefined;
  } catch {
    return undefined;
  }
}
