// Intent's trunk CI status (../../server/intentCiStatusRead.ts) joins the
// mounted project refresh's held trunk check with a Board open: origin
// serves one probe and one fetch for both. The kept and malformed forms then
// ask origin nothing (SEED-435#read-published-ci-inputs-from-local-git
// slice 2). The transfer is held at origin's upload-pack
// (../support/heldUploadPack.ts).

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, expect, test } from "vitest";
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
import type { CiRunAnswer } from "../../test-support/support/baseCiActions.ts";
import {
  readAt,
  refusedMarker,
} from "../../test-support/support/sharedReads.ts";
import {
  judged,
  judgmentCalls,
  runUrl,
  trunkCi,
  trunkCiAncestry,
} from "../../test-support/support/trunkCiAnswers.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

const earlierRun = (): CiRunAnswer =>
  makeMe.aCiRun
    .with({ headSha: judged, conclusion: "success", url: runUrl })
    .please();

// The mounted server whose Review repository holds origin's upload-packs
// after the first, and the trunk it publishes with one earlier passing run.
let server: DashboardServer;
let fixture: string;
let review: string;
let published: PublishedOriginAnswerer;
let pack: ReturnType<typeof heldUploadPack>;

beforeEach(async ({ onTestFinished }) => {
  fixture = mkdtempSync(path.join(tmpdir(), "ci-status-shared-"));
  onTestFinished(() => {
    rmSync(fixture, { recursive: true, force: true });
  });
  server = await startDashboardServer(developmentBoundary);
  review = homeReviewRepository(server.home);
  onTestFinished(async () => {
    await server.close();
    rmSync(review, { recursive: true, force: true });
  });
  published = publishes({ ancestry: trunkCiAncestry });
  const ci = trunkCi(() => [earlierRun()]);
  server.github.serve(
    everyRepository,
    keepingOrigin(
      async (call) => (await ci(call)) ?? published(call),
      published,
    ),
  );
  pack = heldUploadPack(fixture, review, published.origin);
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
    revision: judged,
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
    revision: judged,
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
