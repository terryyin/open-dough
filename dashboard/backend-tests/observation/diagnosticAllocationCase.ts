import type { OriginAnswer } from "../../test-support/originAnswers.ts";
import type { DashboardServer } from "../../test-support/support/dashboardServer.ts";
import {
  everyRepository,
  type RepositoryAnswerer,
} from "../../test-support/support/fakeGitHub.ts";
import { test as base } from "../../test-support/support/pageTest.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
import { sharedAllocationsPublished } from "../../test-support/support/sharedAllocationReads.ts";
import { verifyPublishedBacklog } from "../../test-support/support/sharedReads.ts";

export { expect } from "../../test-support/support/pageTest.ts";

type DiagnosticAllocation = Awaited<
  ReturnType<typeof sharedAllocationsPublished>
>;

export const test = base.extend<{ allocation: DiagnosticAllocation }>({
  // Playwright requires the empty destructuring pattern for independent fixtures.
  // eslint-disable-next-line no-empty-pattern
  allocation: async ({}, use) => {
    const allocation = await sharedAllocationsPublished();
    try {
      await use(allocation);
    } finally {
      await allocation.cleanup();
    }
  },
});

export async function admitAllocation(
  server: DashboardServer,
  { published, revision }: DiagnosticAllocation,
): Promise<void> {
  server.github.serve(everyRepository, published);
  await verifyPublishedBacklog(server, revision);
}

// Keep the routed publication and fault only the expected adding commit.
export function answerSharedAllocation(
  server: DashboardServer,
  { shared, published }: DiagnosticAllocation,
  answer: OriginAnswer | RepositoryAnswerer,
): void {
  const answerAllocation =
    typeof answer === "function" ? answer : () => Promise.resolve(answer);
  server.github.serve(
    everyRepository,
    keepingOrigin(
      (call) =>
        shared.matches(call.request) ? answerAllocation(call) : published(call),
      published,
    ),
  );
}
