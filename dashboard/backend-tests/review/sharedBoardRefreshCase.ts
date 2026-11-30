// A Board open at the mounted authenticated read boundary and a Done Review
// open sharing one project refresh (../../server/projectRefresh.ts), with
// origin's upload-pack held after the probe, or from `heldFrom`
// (`../support/heldUploadPack.ts`), over the given completed history.
import { once } from "node:events";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { onTestFinished } from "vitest";
import { installAuthenticatedReadMiddleware } from "../../server/authenticatedRead.ts";
import { boundaryMiddlewareChain } from "../../server/localBoundary.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import type { SharedVerifiedOriginTrunkOptions } from "../../server/sharedVerifiedOriginTrunk.ts";
import { ReviewSyncDeadline } from "../../server/reviewRepository.ts";
import { storyReview } from "../../server/storyReview.ts";
import type { RepositoryDescription } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";
import { queuedIdentity } from "../../test-support/support/startOrigin.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";
import { heldUploadPack } from "../support/heldUploadPack.ts";

export const subject = { source: "open-dough", identity: queuedIdentity };

export async function sharedRefresh<Name extends string>(
  history: RepositoryDescription<Name>,
  held: { readonly heldFrom?: number } = {},
  checks: SharedVerifiedOriginTrunkOptions = {},
) {
  const { repository, home } = await configuredFixtureProject(history);
  const review = homeReviewRepository(home);
  const pack = heldUploadPack(
    repository.fixture,
    review,
    repository.origin,
    held,
  );
  const refresh = new ProjectRefresh(checks);
  onTestFinished(() => refresh.close());
  // The Board's real read boundary over HTTP, beside the project
  // configuration this case already mounted.
  const middlewares = boundaryMiddlewareChain();
  const closeBoard = installAuthenticatedReadMiddleware(middlewares, refresh);
  const http = createServer((req, res) => {
    middlewares.handle(req, res);
  });
  http.listen(0, "127.0.0.1");
  await once(http, "listening");
  onTestFinished(async () => {
    await closeBoard();
    http.close();
    await once(http, "close");
  });
  const { port } = http.address() as AddressInfo;
  const boundary = { origin: `http://127.0.0.1:${String(port)}` };
  const signal = new AbortController().signal;
  const openReview = () =>
    storyReview({ read: { subject, completed: true } }, signal, {
      refresh,
      syncDeadline: new ReviewSyncDeadline(),
    });
  const board = () =>
    readAt({ baseURL: boundary.origin, origin: boundary.origin }, "");
  return { repository, review, pack, refresh, openReview, board };
}
