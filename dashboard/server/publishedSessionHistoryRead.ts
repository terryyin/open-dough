// The session history read for the local authenticated read boundary
// (`./requestedRead.ts`): `sessions=history` asks the configured project's
// pruned session records (`./publishedSessionHistory.ts`). A first page names
// no revision and pins the trunk the shared refresh confirms for the
// project's Review repository; a later page names that pin and the
// continuation it answered, and reads with no remote request. A history
// that cannot be read answers unavailable with its reason.
import { publishedSessionsRead } from "../src/authenticatedReadRules.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { gitProblem } from "./gitRunner.ts";
import { namesAnotherRead } from "./listedReadParameters.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import {
  readSessionHistory,
  type SessionHistoryAnswer,
} from "./publishedSessionHistory.ts";
import {
  admissionBounds,
  publishedSessionSourceAt,
} from "./publishedSessionSource.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import {
  isPinnedRevision,
  refused,
  type RefusedParameters,
} from "./refusedParameters.ts";
import { ReviewSyncDeadline } from "./reviewRepository.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import { confirmedTrunkRead } from "./storyReviewConfirmedTrunk.ts";

export const sessionHistoryValue = "history";

export type PublishedSessionHistoryRead = {
  readonly kind: "published-session-history";
  // The pin and continuation of a later page.
  readonly page?: { readonly revision: string; readonly after: string };
};

const refusal = refused(
  "A session history read names nothing, or the pin and continuation of its earlier page.",
);

// The session history a request names, undefined when it names none.
export function parsePublishedSessionHistoryRead(
  params: URLSearchParams,
): PublishedSessionHistoryRead | RefusedParameters | undefined {
  const { parameter } = publishedSessionsRead;
  if (params.get(parameter) !== sessionHistoryValue) return undefined;
  if (namesAnotherRead(params, parameter)) return refusal;
  const revision = params.get("revision");
  const after = params.get("after");
  if (revision === null && after === null)
    return { kind: "published-session-history" };
  return isPinnedRevision(revision) && isPinnedRevision(after)
    ? { kind: "published-session-history", page: { revision, after } }
    : refusal;
}

export const readingSessionHistoryOf = (source: PublishedSource) =>
  `the session history of ${source.repository}`;

// The first page's pin: the trunk the shared refresh confirms, falling back
// to the last confirmation when its check fails.
async function confirmedPin(
  source: PublishedSource,
  refresh: ProjectRefresh,
  signal: AbortSignal,
): Promise<string> {
  const trunk = confirmedTrunkRead(refresh, ReviewSyncDeadline.forSession());
  return (
    await publishedSessionSourceAt(source, admissionBounds(trunk, signal))
  ).revision;
}

export async function performPublishedSessionHistoryRead(
  source: PublishedSource,
  { page }: PublishedSessionHistoryRead,
  refresh: ProjectRefresh,
  signal: AbortSignal,
  now = new Date(),
): Promise<Outcome> {
  let sessionHistory: SessionHistoryAnswer;
  try {
    sessionHistory = await readSessionHistory(
      {
        repository: reviewRepositoryPath(source),
        backlogPath: source.backlogPath,
      },
      page === undefined
        ? { pin: await confirmedPin(source, refresh, signal) }
        : { pin: page.revision, continuation: page.after },
      { signal, now },
    );
  } catch (error) {
    if (signal.aborted) throw error;
    sessionHistory = { kind: "unavailable", reason: gitProblem(error) };
  }
  return answered({ sessionHistory });
}
