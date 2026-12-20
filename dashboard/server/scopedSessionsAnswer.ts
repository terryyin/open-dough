import type {
  RetainedAttemptRead,
  RetainedSessionRead,
} from "../src/machineSessionsRevision.ts";
import { sessionKey } from "../src/sessionReference.ts";
import type { ObservedMachineSessions } from "./machineSessionObservation.ts";
import type { SessionsAsk } from "./sessionsAdmission.ts";

export function scopedSessionsAnswer(
  ask: Extract<SessionsAsk, { audience: "attempt" | "session" }>,
  observed: ObservedMachineSessions,
): RetainedAttemptRead | RetainedSessionRead {
  if (ask.audience === "attempt") {
    const attempt = observed.attempts.find(({ id }) => id === ask.attemptId);
    return attempt === undefined
      ? { kind: observed.attemptsReadable ? "missing" : "unreadable" }
      : { kind: "found", attempt };
  }
  const key = sessionKey(ask.session);
  const record = observed.records.find(
    ({ session, doneAt }) =>
      doneAt !== undefined && sessionKey(session) === key,
  );
  if (record === undefined)
    return {
      kind: observed.recordsReadable === false ? "unreadable" : "missing",
    };
  const {
    session: { host, sessionId },
    completion,
    landing,
  } = record;
  return {
    kind: "found",
    record: { session: { host, sessionId }, completion, landing },
  };
}
