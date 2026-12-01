// A server closing while a Board open holds the shared verified trunk check
// (../../server/projectRefresh.ts): its close ends that check and resolves
// only after the held transfer's Git transport has closed, and the waiting
// open is answered rather than left hanging. The transfer is held at the
// origin's upload-pack (../support/heldUploadPack.ts).

import { rmSync } from "node:fs";
import { expect, test } from "../../test-support/support/pageTest.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { backlogPath } from "../review/verifiedOriginTrunkCase.ts";
import {
  gateProcesses,
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "../support/heldUploadPack.ts";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import { readAt } from "../../test-support/support/sharedReads.ts";

test("closing the server ends a held shared check with its transport before close resolves", async () => {
  const repository = await materializeRepository(
    makeMe.aRepository
      .withRevision("published", { files: { [backlogPath]: "Held.\n" } })
      .please(),
  );
  const server = await startDashboardServer(developmentBoundary);
  const review = homeReviewRepository(server.home);
  const pack = heldUploadPack(repository.fixture, review, repository.origin);
  const held = readUntilClosed(pack.heldFifo);
  try {
    const open = readAt(server, "").then(
      ({ status }) => status,
      () => "ended",
    );
    await expect(held).resolves.toBe("held\n");
    await server.close();
    expect(gateProcesses(pack.gate)).toEqual([]);
    await expect(open).resolves.toBeDefined();
  } finally {
    await signalFifo(pack.releaseFifo, false);
    await server.close();
    rmSync(review, { recursive: true, force: true });
    await repository.cleanup();
  }
});
