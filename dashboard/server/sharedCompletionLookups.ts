// One in-flight published completion lookup per mounted refresh, verified
// Review repository, pin and identity set. A Board opening's cards GET and
// its stream snapshot join the same lookup; each applies its own retained
// ledger to the answer. The lookup survives while any waiter remains, the
// last departure aborts it, and a settled lookup (even a failed one) is
// never reused.
import { OutstandingReads } from "../../Distribution/src/skills/dough-execute-plan/scripts/github-request-outstanding.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import { readWaitLimitMs } from "../src/authenticatedReadRules.ts";
import { mapPool } from "../src/boundedPool.ts";
import type { GitCall } from "./gitRunner.ts";
import {
  publishedStoriesReader,
  type PublishedStoryEndpoints,
} from "./storyPublishedEndpoints.ts";

export type PublishedCompletions = ReadonlyMap<string, PublishedStoryEndpoints>;

type VerifiedReview = {
  readonly repository: string;
  readonly env?: GitCall["env"];
  readonly pin: string;
};

// Story lookups under way at once in one lookup; each is mostly Git
// subprocess time, so a few overlap without starving the server.
const storyLookupConcurrency = 8;

type VerifiedLookup = (
  source: PublishedSource,
  review: VerifiedReview,
  identities: readonly string[],
  signal: AbortSignal,
) => Promise<PublishedCompletions>;

// Every identity's completion endpoints at the verified pin, through the
// published owner's shared history reader.
export const publishedCompletions: VerifiedLookup = async (
  source,
  review,
  identities,
  signal,
) => {
  const endpointsOf = publishedStoriesReader(
    source,
    { repository: review.repository, published: review.pin },
    signal,
    review.env,
  );
  const found = await mapPool(
    identities,
    storyLookupConcurrency,
    async (identity) => [identity, await endpointsOf(identity)] as const,
  );
  return new Map(found);
};

export class CompletionLookups {
  private readonly reads = new OutstandingReads<PublishedCompletions>(
    readWaitLimitMs,
  );

  constructor(private readonly lookUp: VerifiedLookup = publishedCompletions) {}

  waitFor(
    source: PublishedSource,
    review: VerifiedReview,
    identities: readonly string[],
    waiter: AbortSignal,
  ): Promise<PublishedCompletions> {
    const ordered = [...new Set(identities)].sort();
    const key = [source.id, review.repository, review.pin, ...ordered].join(
      "\0",
    );
    return this.reads.waitFor(key, waiter, (signal) =>
      this.lookUp(source, review, ordered, signal),
    );
  }
}

const mounted = new WeakMap<object, CompletionLookups>();

// The lookups bound to one mounted reader (its project refresh); `lookups`
// mounts a given set the first time.
export function completionLookupsOf(
  reader: object,
  lookups?: CompletionLookups,
): CompletionLookups {
  const known = mounted.get(reader);
  if (known !== undefined) return known;
  const mounting = lookups ?? new CompletionLookups();
  mounted.set(reader, mounting);
  return mounting;
}
