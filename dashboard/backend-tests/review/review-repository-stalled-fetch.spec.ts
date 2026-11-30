// A quiet Review fetch owns its transport: when its last waiter leaves while
// upload-pack is held, Git and the helper close, so the next sync proceeds
// without the stalled transfer ever being released.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { syncedReviewRepository } from "../../server/reviewRepositoryStorage.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import { git, opened, published } from "./verifiedOriginTrunkCase.ts";
import {
  abandonableHelper,
  heldUploadPack,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

// A Review repository whose first upload-pack is held and may be abandoned.
async function stalledReview() {
  const { repository, source } = await opened(published("Published.\n"));
  const review = reviewRepositoryPath(source);
  const pack = heldUploadPack(repository.fixture, review, repository.origin, {
    heldFrom: 0,
    abandonable: true,
  });
  releaseWhenFinished(pack.releaseFifo, []);
  return {
    repository,
    source,
    review,
    pack,
    ...abandonableHelper(pack.heldFifo),
  };
}

test("the last waiter leaving a held quiet fetch ends its helper and frees the next sync", async () => {
  const { repository, source, review, pack, pid, gone } = await stalledReview();
  const leaving = new AbortController();
  const stalled = syncedReviewRepository(source, leaving.signal);
  const helper = await pid;
  expect(processRunning(helper)).toBe(true);
  leaving.abort();
  await expect(stalled).rejects.toThrow();
  await gone;
  expect(processRunning(helper)).toBe(false);
  await expect(
    syncedReviewRepository(source, new AbortController().signal),
  ).resolves.toBe(review);
  expect(git(review, "rev-parse", `refs/remotes/origin/${source.ref}`)).toBe(
    repository.trunkSha,
  );
  expect(readFileSync(pack.log, "utf8")).toBe("call\nheld\ncall\n");
});

test("a remaining waiter of a held quiet fetch still gets its result", async () => {
  const { repository, source, review, pack, pid } = await stalledReview();
  const leaving = new AbortController();
  const left = syncedReviewRepository(source, leaving.signal);
  const stayed = syncedReviewRepository(source, new AbortController().signal);
  await pid;
  leaving.abort();
  await expect(left).rejects.toThrow();
  await signalFifo(pack.releaseFifo, true);
  await expect(stayed).resolves.toBe(review);
  expect(git(review, "rev-parse", `refs/remotes/origin/${source.ref}`)).toBe(
    repository.trunkSha,
  );
  expect(readFileSync(pack.log, "utf8")).toBe("call\nheld\n");
});
