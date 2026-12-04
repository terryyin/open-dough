// The session history read for the local authenticated read boundary
// (`./requestedRead.ts`): `sessions=history` asks the configured project's
// pruned session records (`./publishedSessionHistory.ts`). A first page names
// no revision and pins the trunk the shared refresh confirms for the
// project's Review repository; a later page names that pin and the
// continuation it answered, and reads with no remote request. A history
// that cannot be read answers unavailable with its reason. A first page the
// last confirmation answers during a sync failure carries that failure.
import {
  publishedSessionsRead,
  sessionHistoryValue,
} from "../src/authenticatedReadRules.ts";
import type { SessionHistoryPage } from "../src/sessionHistoryReadSource.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import { gitProblem } from "./gitRunner.ts";
import { namesAnotherRead } from "./listedReadParameters.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { readSessionHistory } from "./publishedSessionHistory.ts";
import { answered, type Outcome } from "./readOutcome.ts";
import {
  isPinnedRevision,
  refused,
  type RefusedParameters,
} from "./refusedParameters.ts";
import { ReviewSyncDeadline, withSyncFailure } from "./reviewRepository.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";
import {
  openedConfirmedTrunk,
  type ReviewTrunk,
} from "./storyReviewConfirmedTrunk.ts";

export type PublishedSessionHistoryRead = {
  readonly kind: "published-session-history";
  readonly page?: SessionHistoryPage;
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

export async function performPublishedSessionHistoryRead(
  source: PublishedSource,
  { page }: PublishedSessionHistoryRead,
  refresh: ProjectRefresh,
  signal: AbortSignal,
): Promise<Outcome> {
  try {
    const trunk: ReviewTrunk =
      page === undefined
        ? await openedConfirmedTrunk(
            source,
            signal,
            refresh,
            ReviewSyncDeadline.forSession(),
          )
        : {
            repository: reviewRepositoryPath(source),
            published: page.revision,
          };
    const history = await readSessionHistory(
      { repository: trunk.repository, backlogPath: source.backlogPath },
      page ?? { revision: trunk.published },
      { signal, now: new Date() },
    );
    return answered({
      sessionHistory: {
        kind: "answered",
        ...history,
        ...withSyncFailure(trunk.syncFailure),
      },
    });
  } catch (error) {
    if (signal.aborted) throw error;
    return answered({
      sessionHistory: { kind: "unavailable", reason: gitProblem(error) },
    });
  }
}
