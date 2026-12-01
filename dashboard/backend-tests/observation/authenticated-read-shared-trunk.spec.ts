// Simultaneous Board reads of one project (../../server/performedRefRead.ts):
// reads while their verified Git trunk check is held join that check, answer
// its backlog and the time it was asked, and ask GitHub nothing. The transfer
// is held at the origin's upload-pack (../support/heldUploadPack.ts) until
// both demands have reached the shared check. Simultaneous GitHub reads:
// ./authenticated-read-shared-requests.spec.ts.

import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { runGh } from "../../server/ghRead.ts";
import { performVerifiedTrunkRead } from "../../server/performedRefRead.ts";
import type { Outcome } from "../../server/readOutcome.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import {
  demandsJoined,
  opened,
  published,
} from "../review/verifiedOriginTrunkCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  releaseWhenFinished,
  signalFifo,
} from "../support/heldUploadPack.ts";

// When the Board read was asked, if it answered a backlog.
const askedAt = (read: Outcome | undefined) =>
  read?.kind === "answered" && "askedAt" in read.answer
    ? read.answer.askedAt
    : undefined;

vi.mock(import("../../server/ghRead.ts"), async (original) => ({
  ...(await original()),
  runGh: vi.fn(),
}));

test("two reads share one held trunk check and answer the same asked time; a later read checks again", async () => {
  const backlog = "Published membership.\n";
  const { repository, source } = await opened(published(backlog));
  const review = reviewRepositoryPath(source);
  const pack = heldUploadPack(repository.fixture, review, repository.origin);
  // Reuse is zero, so every settled check leaves the next read to ask again.
  const refresh = new ProjectRefresh({ reuseMs: () => 0 });
  const { trunks, pinned } = refresh;
  const board = () =>
    performVerifiedTrunkRead(
      trunks,
      pinned,
      source,
      new AbortController().signal,
      {},
    );
  const held = readUntilClosed(pack.heldFifo);
  const joined = demandsJoined(refresh, 2);
  const reads = [board(), board()];
  releaseWhenFinished(pack.releaseFifo, reads);
  await expect(held).resolves.toBe("held\n");
  await joined;
  await signalFifo(pack.releaseFifo, true);

  const [one, two] = await Promise.all(reads);
  expect(one).toMatchObject({
    kind: "answered",
    answer: { revision: repository.trunkSha, backlog },
  });
  expect(two).toEqual(one);
  expect(readFileSync(pack.log, "utf8")).toBe("call\ncall\nheld\n");
  const recorded = await boardConfirmation(review, source.ref);
  expect(recorded?.revision).toBe(repository.trunkSha);
  expect(one).toMatchObject({
    answer: { confirmedAt: recorded?.confirmedAt },
  });

  // Origin still advertises the confirmed revision, so it probes without
  // fetching.
  const later = await board();
  expect(later).toMatchObject({
    kind: "answered",
    answer: { revision: repository.trunkSha, backlog },
  });
  expect(askedAt(one)).toEqual(expect.any(String));
  expect(askedAt(later)).not.toBe(askedAt(one));
  expect(readFileSync(pack.log, "utf8")).toBe("call\ncall\nheld\ncall\n");
  expect(runGh).not.toHaveBeenCalled();
  await refresh.close();
});
