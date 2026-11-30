import { expect, test, vi } from "vitest";
import { BranchHeads } from "../../server/branchHeads.ts";
import { execGh, runGh } from "../../server/ghRead.ts";
import {
  performBranchHeadRead,
  performOnBranch,
} from "../../server/performedBranchRead.ts";
import { performRevisionCheck } from "../../server/performedRevisionCheck.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { demandVerifiedTrunk } from "../../server/performedRefRead.ts";
import { SharedVerifiedOriginTrunk } from "../../server/sharedVerifiedOriginTrunk.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import { stubRemoteRequestRecording } from "../support/fixtureHome.ts";
import { verifiedBranchHistory } from "./verifiedBranchHistory.ts";

vi.mock(import("../../server/ghRead.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  runGh: vi.fn(),
  execGh: vi.fn(),
  requireCoreReadsAllowed: vi.fn().mockResolvedValue(undefined),
}));

const {
  source,
  branch,
  otherBranch,
  seedPath,
  planPath,
  firstPlan,
  nextPlan,
  firstTime,
  nextTime,
  description,
} = verifiedBranchHistory;

async function branchReads() {
  const {
    repository: { origin, revisions, fixture },
    read: verifyTrunk,
    pinned,
    signal,
  } = await opened(description, source);
  const { trunk: revision, resolved: head, advanced: checkedHead } = revisions;
  publishBranch(origin, source.ref, revision);
  publishBranch(origin, branch, head);
  publishBranch(origin, otherBranch, checkedHead);

  const provider = vi.mocked(runGh);
  const heads = vi.mocked(execGh);
  provider.mockClear();
  heads.mockClear();
  const remote = stubRemoteRequestRecording(fixture);
  const readers = {
    pinned,
    branches: new BranchHeads(),
    trunks: new SharedVerifiedOriginTrunk({ reuseMs: () => 0 }),
  };
  await expect(verifyTrunk()).resolves.toMatchObject({
    kind: "verified",
    revision,
  });

  const read = (params: Record<string, string>) => {
    const request = parseRequestedRead(new URLSearchParams(params));
    switch (request.kind) {
      case "branch-head-at":
        return performBranchHeadRead(readers, source, request, signal);
      case "revision-check":
        return performRevisionCheck(readers, source, request, signal, () =>
          demandVerifiedTrunk(readers.trunks, pinned, source, signal, {
            fresh: true,
          }),
        );
      case "file-at":
      case "commit-time-at":
        if (request.onBranch !== undefined)
          return performOnBranch(
            readers,
            source,
            request,
            request.onBranch,
            signal,
          );
    }
    throw new Error(`Unexpected read: ${request.kind}`);
  };
  const resolve = (branch: string) => read({ revision, branch });
  const fileAt = (head: string, path = planPath) =>
    read({ revision, branch, head, path });
  const timeAt = (head: string) =>
    read({ revision, branch, head, path: planPath, committed: "last" });
  const check = (watch: string) => read({ since: revision, watch });
  return {
    origin,
    revision,
    head,
    checkedHead,
    provider,
    heads,
    remote,
    resolve,
    fileAt,
    timeAt,
    check,
  };
}

test("reads recorded plans only at heads verified by Git", async () => {
  const {
    origin,
    revision,
    head,
    checkedHead,
    provider,
    heads,
    remote,
    resolve,
    fileAt,
    check,
  } = await branchReads();
  const expectPlan = async (head: string, text: string) => {
    const before = remote.requests();
    await expect(fileAt(head)).resolves.toEqual({
      kind: "answered",
      answer: { revision: head, path: planPath, text },
    });
    expect(provider).not.toHaveBeenCalled();
    expect(remote.requests()).toEqual(before);
  };
  const unrecorded = {
    kind: "refused",
    status: 404,
    message:
      "That branch is not recorded by a Taken entry's agent profile at this source revision.",
  };

  await expect(resolve(otherBranch)).resolves.toEqual(unrecorded);
  await expect(resolve("origin/main")).resolves.toEqual(unrecorded);
  await expect(fileAt(head)).resolves.toEqual({
    kind: "refused",
    status: 409,
    message: "That branch head was not resolved by this read boundary.",
  });
  expect(provider).not.toHaveBeenCalled();

  await expect(resolve(branch)).resolves.toEqual({
    kind: "answered",
    answer: { revision, branch, head },
  });
  expect(provider).not.toHaveBeenCalled();
  expect(heads).not.toHaveBeenCalled();

  await expect(fileAt(head, seedPath)).resolves.toMatchObject({
    kind: "refused",
    status: 404,
  });
  expect(provider).not.toHaveBeenCalled();
  await expectPlan(head, firstPlan);
  provider.mockClear();

  publishBranch(origin, branch, checkedHead);
  await expect(check(otherBranch)).resolves.toEqual(unrecorded);
  expect(heads).not.toHaveBeenCalled();
  expect(provider).not.toHaveBeenCalled();
  await expect(check(branch)).resolves.toMatchObject({
    kind: "answered",
    answer: {
      revision,
      changed: false,
      branches: [{ branch, head: checkedHead }],
    },
  });
  await expectPlan(checkedHead, nextPlan);
  expect(heads).not.toHaveBeenCalled();
});

test("reads a recorded plan's history at each verified branch head without a remote request", async () => {
  const {
    origin,
    head,
    checkedHead,
    provider,
    heads,
    remote,
    resolve,
    timeAt,
    check,
  } = await branchReads();
  await expect(timeAt(head)).resolves.toMatchObject({
    kind: "refused",
    status: 409,
  });
  await expect(resolve(branch)).resolves.toMatchObject({ answer: { head } });
  publishBranch(origin, branch, checkedHead);
  await expect(check(branch)).resolves.toMatchObject({
    answer: { branches: [{ branch, head: checkedHead }] },
  });
  const before = remote.requests();
  await expect(timeAt(head)).resolves.toEqual({
    kind: "answered",
    answer: { revision: head, path: planPath, committedAt: firstTime },
  });
  await expect(timeAt(checkedHead)).resolves.toEqual({
    kind: "answered",
    answer: { revision: checkedHead, path: planPath, committedAt: nextTime },
  });
  expect(remote.requests()).toEqual(before);
  expect(provider).not.toHaveBeenCalled();
  expect(heads).not.toHaveBeenCalled();
});
