// Intent's trunk CI status (../../server/intentCiStatusRead.ts) joins the
// mounted project refresh's held trunk check with a Board open: origin
// serves one probe and one fetch for both. The kept and malformed forms then
// ask origin nothing (SEED-435#read-published-ci-inputs-from-local-git
// slice 2). The transfer is held at origin's upload-pack
// (../support/heldUploadPack.ts).

import { rmSync } from "node:fs";
import { beforeEach, expect, test } from "vitest";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import {
  keepingOrigin,
  type PublishedOriginAnswerer,
} from "../../test-support/support/publishedRepository.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import {
  readAt,
  refusedMarker,
} from "../../test-support/support/sharedReads.ts";
import {
  judgmentCalls,
  runUrl,
  trunkCi,
  trunkCiHistory,
} from "../../test-support/support/trunkCiAnswers.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

// The mounted server whose Review repository holds origin's upload-packs
// after the first, and the trunk it publishes with one earlier passing run.
let server: DashboardServer;
let review: string;
let published: PublishedOriginAnswerer;
let login: string;
let pack: ReturnType<typeof heldUploadPack>;

beforeEach(async ({ onTestFinished }) => {
  const history = await materializeRepository(trunkCiHistory().please());
  onTestFinished(history.cleanup);
  login = history.revisions.login;
  server = await startDashboardServer(developmentBoundary);
  review = homeReviewRepository(server.home);
  onTestFinished(async () => {
    await server.close();
    rmSync(review, { recursive: true, force: true });
  });
  published = publishes(
    {},
    { origin: history.origin, revision: history.revisions.published },
  );
  const ci = trunkCi(() => [
    makeMe.aCiRun
      .with({ headSha: login, conclusion: "success", url: runUrl })
      .please(),
  ]);
  server.github.serve(
    everyRepository,
    keepingOrigin(
      async (call) => (await ci(call)) ?? published(call),
      published,
    ),
  );
  pack = heldUploadPack(history.fixture, review, published.origin);
  releaseWhenFinished(pack.releaseFifo, []);
});

test("a cold trunk CI status joins the Board's held check, and kept and malformed status ask origin nothing", async () => {
  const held = readUntilClosed(pack.heldFifo);
  const before = server.github.calls.length;
  const board = readAt(server, "");
  await expect(held).resolves.toBe("held\n");
  const status = readAt(server, "&intent=ci-status");
  await refusedMarker(server);
  await signalFifo(pack.releaseFifo, true);
  const [boardAnswer, statusAnswer] = await Promise.all([board, status]);
  expect(boardAnswer.status).toBe(200);
  expect(JSON.parse(boardAnswer.body)).toMatchObject({
    revision: published.revision,
  });
  expect(JSON.parse(statusAnswer.body)).toMatchObject({
    branch: "main",
    state: "pass",
    revision: login,
    freshness: "fresh",
  });
  // One probe and one fetch served both demands.
  expect(pack.calls()).toBe(2);
  expect(judgmentCalls(server.github.calls.slice(before))).toEqual([
    "actions-runs",
    "actions-workflow",
  ]);

  const kept = await readAt(server, "&intent=ci-status&kept=1");
  expect(JSON.parse(kept.body)).toMatchObject({
    revision: login,
    freshness: "kept",
  });
  for (const query of [
    "&intent=ci-status&kept=yes",
    "&intent=ci-status&judged=main..other",
    `&intent=ci-status&revision=${published.revision}`,
  ]) {
    const refused = await readAt(server, query);
    expect(refused.status, query).toBe(400);
  }
  expect(pack.calls()).toBe(2);
  expect(judgmentCalls(server.github.calls.slice(before))).toEqual([
    "actions-runs",
    "actions-workflow",
  ]);
});
