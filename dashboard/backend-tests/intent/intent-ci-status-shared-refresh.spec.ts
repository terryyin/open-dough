// Intent's trunk CI status (../../server/intentCiStatusRead.ts) joins the
// mounted project refresh's held trunk check with a Board open: origin
// serves one probe and one fetch for both. The kept and malformed forms then
// ask origin nothing (SEED-435#read-published-ci-inputs-from-local-git
// slice 2). The transfer is held at origin's upload-pack
// (../support/heldUploadPack.ts).

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "../../test-support/support/pageTest.ts";
import {
  developmentBoundary,
  startDashboardServer,
} from "../../test-support/support/dashboardServer.ts";
import {
  everyRepository,
  publishes,
} from "../../test-support/support/fakeGitHub.ts";
import { keepingOrigin } from "../../test-support/support/publishedRepository.ts";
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
  signalFifo,
} from "../support/heldUploadPack.ts";

const earlierRun = (): CiRunAnswer =>
  makeMe.aCiRun
    .with({ headSha: judged, conclusion: "success", url: runUrl })
    .please();

test("a cold trunk CI status joins the Board's held check, and kept and malformed status ask origin nothing", async () => {
  const server = await startDashboardServer(developmentBoundary);
  const fixture = mkdtempSync(path.join(tmpdir(), "ci-status-shared-"));
  const published = publishes({ ancestry: trunkCiAncestry });
  const ci = trunkCi(published.revision, () => [earlierRun()]);
  server.github.serve(
    everyRepository,
    keepingOrigin(
      async (call) => (await ci(call)) ?? published(call),
      published,
    ),
  );
  const review = homeReviewRepository(server.home);
  const pack = heldUploadPack(fixture, review, published.origin);
  const held = readUntilClosed(pack.heldFifo);
  const before = server.github.calls.length;
  try {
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
  } finally {
    await signalFifo(pack.releaseFifo, false);
    await server.close();
    rmSync(review, { recursive: true, force: true });
    rmSync(fixture, { recursive: true, force: true });
  }
});
