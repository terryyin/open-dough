import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import {
  freshPin,
  git,
  heldUploadPack,
  observedTrunk,
  opened,
  published,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "./verifiedOriginTrunkCase.ts";

const branch = "story/feature";

// The shared check's answer that also covered `branch` at `head`.
const coveredTrunk = (revision: string, backlog: string, head: string) => {
  const observed = observedTrunk(revision, backlog);
  return {
    ...observed,
    value: {
      ...observed.value,
      trunk: { ...observed.value.trunk, required: [{ branch, head }] },
    },
  };
};

test("a demand for a branch the held check lacks is answered by the next check, without widening the Board watch", async () => {
  const backlog = "Published membership.\n";
  const { repository, source, pinned } = await opened(published(backlog));
  git(repository.integration, "push", "--quiet", "origin", `HEAD:${branch}`);
  const review = reviewRepositoryPath(source);
  const { heldFifo, releaseFifo, log } = heldUploadPack(
    repository.fixture,
    review,
    repository.origin,
  );
  const held = readUntilClosed(heldFifo);
  const checks = new SharedVerifiedOriginTrunk();
  const board = checks.demand(source, pinned, new AbortController().signal);
  const leaving = new AbortController();
  const left = checks.demand(source, freshPin(), leaving.signal, {
    required: [branch],
  });
  const stayed = checks.demand(
    source,
    freshPin(),
    new AbortController().signal,
    { required: [branch] },
  );
  releaseWhenFinished(releaseFifo, [board, left, stayed]);
  await expect(held).resolves.toBe("held\n");
  leaving.abort();
  await expect(left).resolves.toEqual({ kind: "departed" });
  await signalFifo(releaseFifo, true);
  const covered = coveredTrunk(
    repository.trunkSha,
    backlog,
    repository.trunkSha,
  );
  await expect(board).resolves.toEqual(
    observedTrunk(repository.trunkSha, backlog),
  );
  await expect(stayed).resolves.toEqual(covered);
  // The first check's advertisement and fetch, then one advertisement for
  // the trunk and the required branch together and the transfer that keeps
  // the branch head under a Board-owned ref.
  expect(readFileSync(log, "utf8")).toBe("call\ncall\nheld\ncall\ncall\n");
  await expect(
    checks.demand(source, freshPin(), new AbortController().signal, {
      required: [branch],
    }),
  ).resolves.toEqual(covered);
  expect(readFileSync(log, "utf8")).toBe("call\ncall\nheld\ncall\ncall\n");
  await expect(
    checks.demand(source, freshPin(), new AbortController().signal, {
      required: [branch],
      fresh: true,
    }),
  ).resolves.toEqual(covered);
  // The kept head needs no second transfer.
  expect(readFileSync(log, "utf8")).toBe(
    "call\ncall\nheld\ncall\ncall\ncall\n",
  );
  await expect(boardConfirmation(review, source.ref)).resolves.toEqual({
    revision: repository.trunkSha,
    confirmedAt: expect.any(String) as unknown,
  });
});
