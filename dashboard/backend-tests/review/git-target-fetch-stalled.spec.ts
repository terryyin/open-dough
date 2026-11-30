// A fetch owns its transport: when its caller leaves while upload-pack is
// held, Git and the helper close, so the next fetch on the same common Git
// directory proceeds without the stalled transfer being released.
import path from "node:path";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  fetchAdvertisedCommit,
  fetchGitTarget,
} from "../../server/gitTargetFetch.ts";
import { processRunning } from "../../test-support/support/processGroup.ts";
import { git, opened, published } from "./verifiedOriginTrunkCase.ts";
import {
  abandonableHelper,
  heldUploadPack,
  releaseWhenFinished,
} from "../support/heldUploadPack.ts";

// A reader of a published origin whose first upload-pack is held and may be
// abandoned.
async function stalledReader() {
  const { repository } = await opened(published("Published.\n"));
  const reader = path.join(repository.fixture, "reader");
  const pack = heldUploadPack(repository.fixture, reader, repository.origin, {
    heldFrom: 0,
    abandonable: true,
  });
  releaseWhenFinished(pack.releaseFifo, []);
  const call = (signal: AbortSignal) => ({
    cwd: reader,
    signal,
    maxBuffer: 1024 * 1024,
  });
  return {
    trunkSha: repository.trunkSha,
    reader,
    log: pack.log,
    call,
    ...abandonableHelper(pack.heldFifo),
  };
}

test("the last waiter leaving a held named-target fetch ends its helper and frees the next fetch", async () => {
  const { trunkSha, reader, log, call, pid, gone } = await stalledReader();
  const leaving = new AbortController();
  const stalled = fetchGitTarget("origin", "main", call(leaving.signal));
  const helper = await pid;
  expect(processRunning(helper)).toBe(true);
  leaving.abort();
  await expect(stalled).rejects.toThrow();
  await gone;
  expect(processRunning(helper)).toBe(false);
  await fetchGitTarget("origin", "main", call(new AbortController().signal));
  expect(git(reader, "rev-parse", "FETCH_HEAD")).toBe(trunkSha);
  expect(readFileSync(log, "utf8")).toBe("call\nheld\ncall\n");
});

test("stopping an advertised-commit fetch held in upload-pack ends its helper", async () => {
  const { trunkSha, reader, log, call, pid, gone } = await stalledReader();
  const caller = new AbortController();
  const stalled = fetchAdvertisedCommit(
    "origin",
    trunkSha,
    call(caller.signal),
  );
  const helper = await pid;
  expect(processRunning(helper)).toBe(true);
  caller.abort();
  await expect(stalled).rejects.toThrow();
  await gone;
  expect(processRunning(helper)).toBe(false);
  await fetchAdvertisedCommit(
    "origin",
    trunkSha,
    call(new AbortController().signal),
  );
  expect(git(reader, "rev-parse", `${trunkSha}^{commit}`)).toBe(trunkSha);
  expect(readFileSync(log, "utf8")).toBe("call\nheld\ncall\n");
});
