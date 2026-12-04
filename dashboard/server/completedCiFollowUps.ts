// Resolve retained records through the existing published completion owner,
// all read in Review at one trunk the mounted refresh verified.
import type { PublishedSource } from "../src/publishedSource.ts";
import type { FollowUpLedger } from "./ciFollowUpStore.ts";
import { localRecordGitCall } from "./localPinnedRecords.ts";
import type { ProjectRefresh } from "./projectRefresh.ts";
import { publishedStoriesReader } from "./storyPublishedEndpoints.ts";
import { mapPool } from "../src/boundedPool.ts";
import { verifiedSnapshot } from "./verifiedBranchHistory.ts";

type Landing = FollowUpLedger["landings"][string];
export type SelectedLanding = Landing & { readonly at: string };

// The mounted refresh whose verified trunk admits follow-up Git.
export type FollowUpRefresh = Pick<ProjectRefresh, "pinned" | "trunks">;

// Thrown when the trunk or a relevant endpoint is unread; the local JSON
// adapter answers it as a retryable 503.
export class UnreadFollowUpEvidence extends Error {}

// Detail limits the candidates to its requested identity and revision.
export type FollowUpRequest = {
  readonly identity: string;
  readonly revision: string;
};

// Story lookups under way at once in one cards read; each is mostly Git
// subprocess time, so a few overlap without starving the server.
const storyLookupConcurrency = 8;

type CompletedFollowUps = {
  readonly publishedRevision?: string;
  readonly landings: readonly SelectedLanding[];
};

export async function completedFollowUps(
  source: PublishedSource,
  ledger: FollowUpLedger,
  refresh: FollowUpRefresh,
  signal: AbortSignal,
  requested?: FollowUpRequest,
): Promise<CompletedFollowUps> {
  const candidates = Object.values(ledger.landings).filter(
    (landing) =>
      landing.project === source.id &&
      landing.identity !== undefined &&
      (landing.request !== undefined || landing.assessment !== undefined) &&
      (requested === undefined ||
        (landing.identity === requested.identity &&
          landing.revision === requested.revision)),
  );
  if (candidates.length === 0) return { landings: [] };
  const snapshot = await verifiedSnapshot(source, refresh, signal);
  if (snapshot === undefined)
    throw new UnreadFollowUpEvidence(
      `The published head of ${source.ref} could not be verified.`,
    );
  const review = localRecordGitCall(source, signal);
  const endpointsOf = publishedStoriesReader(
    source,
    { repository: review.cwd, published: snapshot.trunk },
    signal,
    review.env,
  );
  const identities = [
    ...new Set(candidates.flatMap(({ identity }) => identity ?? [])),
  ];
  const found = await mapPool(
    identities,
    storyLookupConcurrency,
    async (identity) => {
      const endpoints = await endpointsOf(identity);
      if (endpoints.kind === "unavailable")
        throw new UnreadFollowUpEvidence(endpoints.explanation);
      if (endpoints.kind !== "facts") return [];
      const facts = endpoints.facts;
      const revision =
        facts.mode === "trunk" ? facts.completion : facts.landing?.merge;
      const landing = candidates.find(
        (candidate) =>
          candidate.identity === identity &&
          candidate.target === `refs/heads/${source.ref}` &&
          candidate.revision === revision,
      );
      return landing === undefined
        ? []
        : [{ ...landing, at: facts.completedAt }];
    },
  );
  return { publishedRevision: snapshot.trunk, landings: found.flat() };
}
