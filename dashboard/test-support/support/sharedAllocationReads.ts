import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { describedRevisions } from "../describedRevisions.ts";
import { madeCommitAnswer } from "../pathHistoryAnswers.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";
import type { GhRequest } from "./ghRequest.ts";
import {
  keepingOrigin,
  publishes,
  type PublishedOriginAnswerer,
} from "./publishedRepository.ts";
import { servedHolding, sharedReadsFacts } from "./sharedReads.ts";

export const sharedAgentPath = ".planning/agents/yui-chan.json";
export const otherAgentPath = ".planning/agents/akiho-chan.json";

export const profileAdditionRead = (revision: string, path = sharedAgentPath) =>
  `&revision=${revision}&path=${encodeURIComponent(path)}&committed=added`;

export const readsProfileAddition =
  (revision: string, path = sharedAgentPath) =>
  (query: URLSearchParams) =>
    query.get("revision") === revision &&
    query.get("path") === path &&
    query.get("committed") === "added";

export const addingCommit = (sha: string) => (request: GhRequest) =>
  request.kind === "commit" && request.sha === sha;

const sharedAllocator = {
  name: "Shared Allocator",
  email: "shared@example.test",
  date: "2026-10-01T08:00:00.000Z",
};
const otherAllocator = {
  name: "Other Allocator",
  email: "other@example.test",
  date: "2026-10-02T08:00:00.000Z",
};

function allocation(
  revision: string,
  path: string,
  sha: string,
  committerName: string,
  committedAt: string,
  login: string,
) {
  return {
    path,
    sha,
    committerName,
    committedAt,
    login,
    query: profileAdditionRead(revision, path),
    matches: addingCommit(sha),
    asked: `commit ${sha}`,
    answer: {
      revision,
      path,
      added: { commit: sha, committerName, committedAt, login },
    },
  };
}

// The Board admits the tip of one real history. Its two profiles were
// added by different commits, and GitHub matches each to its own account.
export async function sharedAllocationsPublished(label = "Shared allocations") {
  const { agentProfiles, ...facts } = sharedReadsFacts();
  const history = makeMe.aRepository
    .withRevision("sharedAddition", {
      message: label,
      committer: sharedAllocator,
      agentProfiles: agentProfiles.slice(0, 1),
    })
    .withRevision("otherAddition", {
      committer: otherAllocator,
      agentProfiles: agentProfiles.slice(1),
    })
    .withRevision("published", facts)
    .please();
  const repository = await materializeRepository(history);
  const {
    sharedAddition,
    otherAddition,
    published: revision,
  } = repository.revisions;
  const shared = allocation(
    revision,
    sharedAgentPath,
    sharedAddition,
    sharedAllocator.name,
    sharedAllocator.date,
    "shared-allocator",
  );
  const other = allocation(
    revision,
    otherAgentPath,
    otherAddition,
    otherAllocator.name,
    otherAllocator.date,
    "other-allocator",
  );
  const publication = publishes(
    describedRevisions(history, repository.revisions).published,
    { origin: repository.origin, revision },
  );
  const published = keepingOrigin((call) => {
    for (const each of [shared, other]) {
      if (each.matches(call.request)) {
        return Promise.resolve(
          madeCommitAnswer({
            sha: each.sha,
            committer: each.committerName,
            committedAt: new Date(each.committedAt),
            login: each.login,
            files: [],
          }),
        );
      }
    }
    return publication(call);
  }, publication) as PublishedOriginAnswerer;
  return { published, revision, shared, other, cleanup: repository.cleanup };
}

export function allocationRequestsSince(
  server: { readonly github: FakeGitHub },
  before: number,
  withRepository = false,
): string[] {
  return server.github.calls
    .slice(before)
    .flatMap(({ request }) =>
      request.kind === "commit"
        ? [
            `${withRepository ? `${request.repository} ` : ""}commit ${request.sha}`,
          ]
        : [],
    );
}

export async function stalledAllocation(
  server: Parameters<typeof servedHolding>[0],
) {
  const { published, shared, cleanup } = await sharedAllocationsPublished();
  try {
    const held = await servedHolding(
      server,
      shared.matches,
      undefined,
      published,
    );
    return {
      query: shared.query,
      asked: shared.asked,
      release: async () => {
        held.release();
        await cleanup();
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
