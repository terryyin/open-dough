// A named-target fetch owns its transport: when its last waiter leaves while
// upload-pack is held, Git and the helper close, so the next fetch on the same
// common Git directory proceeds without the stalled transfer being released.
import path from "node:path";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { fetchGitTarget } from "../../server/gitTargetFetch.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import {
  abandonableHelper,
  git,
  heldUploadPack,
  opened,
  published,
  releaseWhenFinished,
} from "./verifiedOriginTrunkCase.ts";

test("the last waiter leaving a held named-target fetch ends its helper and frees the next fetch", async () => {
  const { repository } = await opened(published("Published.\n"));
  const clone = path.join(repository.fixture, "named-target");
  const pack = heldUploadPack(repository.fixture, clone, repository.origin, {
    heldFrom: 0,
    abandonable: true,
  });
  releaseWhenFinished(pack.releaseFifo, []);
  const { pid, gone } = abandonableHelper(pack.heldFifo);
  const call = (signal: AbortSignal) => ({
    cwd: clone,
    signal,
    maxBuffer: 1024 * 1024,
  });
  const leaving = new AbortController();
  const stalled = fetchGitTarget("origin", "main", call(leaving.signal));
  const helper = await pid;
  expect(processRunning(helper)).toBe(true);
  leaving.abort();
  await expect(stalled).rejects.toThrow();
  await gone;
  expect(processRunning(helper)).toBe(false);
  await fetchGitTarget("origin", "main", call(new AbortController().signal));
  expect(git(clone, "rev-parse", "FETCH_HEAD")).toBe(repository.trunkSha);
  expect(readFileSync(pack.log, "utf8")).toBe("call\nheld\ncall\n");
});
