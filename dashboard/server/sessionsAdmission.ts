// Sessions read admission: which audience asks, the Done history an overview
// read names (`../src/sessionHistory.ts`), the held revision, and
// whether the ask must be answered by an observation begun after it arrived.
import type { IncomingHttpHeaders } from "node:http";
import {
  retainedSessionScope,
  retainedSessionScopeSchema,
  sessionsAttemptAudience,
  sessionsAttemptIdSchema,
  sessionsAttemptParameter,
  sessionsAudienceParameter,
  sessionsChangesHeader,
  sessionsFreshHeader,
  sessionsRevisionHeader,
} from "../src/machineSessionsRevision.ts";
import {
  historyKeysLimit,
  latestLimit,
  sessionHistoryFrom,
  type SessionHistory,
} from "../src/sessionHistory.ts";
import type { SessionReference } from "../src/sessionReference.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { requireExactQuery } from "./sessionAdmission.ts";

type SessionsAudience =
  | {
      readonly audience: "overview";
      readonly history?: SessionHistory | undefined;
    }
  | { readonly audience: "attempt"; readonly attemptId: string }
  | { readonly audience: "session"; readonly session: SessionReference };

export type SessionsAsk = SessionsAudience & {
  // The revision of the asked answer the viewer holds, if any.
  readonly held: string | undefined;
  // The read must be answered by an observation begun after it arrived.
  readonly fresh: boolean;
  // The viewer can read the overview's changes since its held revision.
  readonly changes?: boolean;
};

export type AdmittedSessions = SessionsAsk & { readonly kind: "sessions" };

function audienceOf(url: URL): SessionsAudience {
  const asked = url.searchParams.getAll(sessionsAudienceParameter);
  if (asked.length === 1 && asked[0] === sessionsAttemptAudience) {
    requireExactQuery(
      url,
      [sessionsAudienceParameter, sessionsAttemptParameter],
      "sessions",
    );
    const attempt = sessionsAttemptIdSchema.safeParse(
      url.searchParams.get(sessionsAttemptParameter),
    );
    if (attempt.success)
      return { audience: "attempt", attemptId: attempt.data };
  } else if (asked.length === 1 && asked[0] === retainedSessionScope.audience) {
    const { host, session } = retainedSessionScope;
    requireExactQuery(
      url,
      [sessionsAudienceParameter, host, session],
      "sessions",
    );
    const scope = retainedSessionScopeSchema.safeParse({
      host: url.searchParams.get(host),
      sessionId: url.searchParams.get(session),
    });
    if (scope.success) return { audience: "session", session: scope.data };
  } else if (
    asked.length === 0 &&
    !url.searchParams.has(sessionsAttemptParameter) &&
    !url.searchParams.has(retainedSessionScope.host) &&
    !url.searchParams.has(retainedSessionScope.session)
  ) {
    const history = sessionHistoryFrom(url.searchParams);
    if (history === "oversized")
      throw new RefusedRequest(
        400,
        `The sessions request names more history than ${String(historyKeysLimit)} keys or the ${String(latestLimit)} latest sessions.`,
      );
    if (history !== "malformed") return { audience: "overview", history };
  }
  throw new RefusedRequest(400, "The sessions request is malformed.");
}

// The admitted read for a GET of `url` carrying `headers`.
export function sessionsRequest(
  url: URL,
  headers: IncomingHttpHeaders,
): AdmittedSessions {
  const held = headers[sessionsRevisionHeader];
  const fresh = headers[sessionsFreshHeader];
  return {
    kind: "sessions",
    ...audienceOf(url),
    held: typeof held === "string" ? held : undefined,
    fresh: typeof fresh === "string",
    changes: typeof headers[sessionsChangesHeader] === "string",
  };
}
