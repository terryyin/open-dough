import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { takenPin } from "../../server/storyReviewTakenPin.ts";
import { keptHead } from "../../server/verifiedBoardBranches.ts";
import {
  freshPin,
  git,
  observedTrunk,
  opened,
  published,
} from "./verifiedOriginTrunkCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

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

// Publishes a new commit on `branch`.
const advanced = (integration: string) => {
  git(integration, "commit", "--quiet", "--allow-empty", "-m", "advance");
  git(integration, "push", "--quiet", "origin", `HEAD:${branch}`);
};

test("a required branch that moves during the shared transfer fails only its demand: the Board and its confirmation advance", async () => {
  const backlog = "Published membership.\n";
  const { repository, source, pinned } = await opened(published(backlog));
  git(repository.integration, "push", "--quiet", "origin", `HEAD:${branch}`);
  const review = reviewRepositoryPath(source);
  // The first check's probe, trunk fetch and branch transfer pass; the next
  // check's probe passes and its branch transfer is held.
  const { heldFifo, releaseFifo } = heldUploadPack(
    repository.fixture,
    review,
    repository.origin,
    { heldFrom: 4 },
  );
  // No settled check is reused, so the Board demand joins the running one.
  const checks = new SharedVerifiedOriginTrunk({ reuseMs: () => 0 });
  const demand = (required: string[] = []) =>
    checks.demand(source, pinned, new AbortController().signal, { required });
  await expect(demand([branch])).resolves.toEqual(
    coveredTrunk(repository.trunkSha, backlog, repository.trunkSha),
  );
  const former = await boardConfirmation(review, source.ref);
  advanced(repository.integration);

  const held = readUntilClosed(heldFifo);
  const requiring = demand([branch]);
  const board = demand();
  releaseWhenFinished(releaseFifo, [requiring, board]);
  await expect(held).resolves.toBe("held\n");
  advanced(repository.integration);
  await signalFifo(releaseFifo, true);

  const observed = observedTrunk(repository.trunkSha, backlog);
  const answered = {
    ...observed,
    value: {
      ...observed.value,
      trunk: { ...observed.value.trunk, unconfirmed: [branch] },
    },
  };
  await expect(board).resolves.toEqual(answered);
  await expect(requiring).resolves.toEqual(answered);
  const recorded = await boardConfirmation(review, source.ref);
  expect((recorded?.confirmedAt ?? "") > (former?.confirmedAt ?? "")).toBe(
    true,
  );
  // The requiring demand keeps the head it was last confirmed at.
  await expect(
    keptHead(branch, { cwd: review, maxBuffer: 1024 * 1024 }),
  ).resolves.toBe(repository.trunkSha);
});

test("a required branch deleted on origin is a confirmed absence, and a Taken read no longer answers its kept head", async () => {
  const backlog = "Published membership.\n";
  const { repository, source, pinned, signal } = await opened(
    published(backlog),
  );
  git(repository.integration, "push", "--quiet", "origin", `HEAD:${branch}`);
  const checks = new SharedVerifiedOriginTrunk();
  const required = () =>
    checks.demand(source, pinned, signal, { required: [branch], fresh: true });
  await expect(required()).resolves.toEqual(
    coveredTrunk(repository.trunkSha, backlog, repository.trunkSha),
  );
  git(repository.integration, "push", "--quiet", "origin", `:${branch}`);

  const observed = observedTrunk(repository.trunkSha, backlog);
  await expect(required()).resolves.toEqual({
    ...observed,
    value: {
      ...observed.value,
      trunk: { ...observed.value.trunk, required: [{ branch, head: null }] },
    },
  });
  const read = await takenPin(source, signal, undefined);
  expect("head" in read && (await read.head(branch))).toBeUndefined();
});
