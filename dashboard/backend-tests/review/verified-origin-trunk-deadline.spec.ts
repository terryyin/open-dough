// A synced project's shared trunk check held past its read deadline: what it
// leaves running, and what the next open does.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { reviewRepositoryPath } from "../../server/reviewRepository.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import {
  backlogPath,
  freshPin,
  git,
  observedTrunk,
  opened,
} from "./verifiedOriginTrunkCase.ts";
import {
  gateProcesses,
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

// A project whose check recorded `former`, with origin since moved to `later`.
async function synced() {
  const backlog = "Published membership.\n";
  const opening = await opened(
    makeMe.aRepository
      .withRevision("former", { files: { [backlogPath]: "Former.\n" } })
      .withRevision("later", { files: { [backlogPath]: backlog } })
      .please(),
  );
  await opening.read("former");
  const { origin, revisions } = opening.repository;
  git(
    origin,
    "update-ref",
    `refs/heads/${opening.source.ref}`,
    revisions.later,
  );
  return { ...opening, backlog, later: revisions.later };
}

test("a synced transfer held past the read deadline is ended and the next open starts a new check", async () => {
  const { repository, source, pinned, backlog, later } = await synced();
  const { heldFifo, releaseFifo } = heldUploadPack(
    repository.fixture,
    reviewRepositoryPath(source),
    repository.origin,
  );
  const held = readUntilClosed(heldFifo);
  const deadlines: AbortController[] = [];
  const checks = new SharedVerifiedOriginTrunk({
    reuseMs: () => 0,
    deadline: () => {
      const deadline = new AbortController();
      deadlines.push(deadline);
      return deadline.signal;
    },
  });
  const stalled = expect(
    checks.demand(source, pinned, new AbortController().signal),
  ).rejects.toMatchObject({ reason: { kind: "timed-out" } });
  await expect(held).resolves.toBe("held\n");
  deadlines[0]?.abort();
  await stalled;
  const heldAgain = readUntilClosed(heldFifo);
  const reopened = checks.demand(
    source,
    freshPin(),
    new AbortController().signal,
  );
  releaseWhenFinished(releaseFifo, [reopened]);
  await expect(heldAgain).resolves.toBe("held\n");
  await signalFifo(releaseFifo, true);
  await expect(reopened).resolves.toEqual(observedTrunk(later, backlog));
});

test("a synced probe held past the read deadline is ended with its transport", async () => {
  const { repository, source, pinned } = await synced();
  const { heldFifo, releaseFifo, gate } = heldUploadPack(
    repository.fixture,
    reviewRepositoryPath(source),
    repository.origin,
    { heldFrom: 0 },
  );
  const held = readUntilClosed(heldFifo);
  const deadline = new AbortController();
  const checks = new SharedVerifiedOriginTrunk({
    reuseMs: () => 0,
    deadline: () => deadline.signal,
  });
  const stalled = checks.demand(source, pinned, new AbortController().signal);
  releaseWhenFinished(releaseFifo, [stalled]);
  await expect(held).resolves.toBe("held\n");
  deadline.abort();
  await expect(stalled).rejects.toMatchObject({
    reason: { kind: "timed-out" },
  });
  await expect.poll(() => gateProcesses(gate)).toEqual([]);
});
