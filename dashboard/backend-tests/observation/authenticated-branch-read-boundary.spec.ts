import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../../Distribution/tests/support/published-seed.mjs";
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

vi.mock(import("../../server/ghRead.ts"), async (importOriginal) => ({
  ...(await importOriginal()),
  runGh: vi.fn(),
  execGh: vi.fn(),
  requireCoreReadsAllowed: vi.fn().mockResolvedValue(undefined),
}));

const source = makeMe.aPublishedSource.openDough.please();
const branch = "story/recorded";
const otherBranch = "story/unrecorded";
const seedPath = ".planning/seeds/SEED-branch.md";
const planPath = ".planning/slice-plans/092-branch/PLAN.md";
const firstPlan = "# First branch plan\n\n## Slices\n";
const nextPlan = "# Updated branch plan\n\n## Slices\n";
function storyEntry(anchor: string, title: string) {
  return makeMe.aBacklogEntry
    .with({
      title,
      identity: `SEED-branch#${anchor}`,
      href: `seeds/SEED-branch.md#${anchor}`,
    })
    .please();
}

const branchStory = storyEntry("story", "Branch story");
const trunkStory = storyEntry("trunk", "Trunk story");

const description = makeMe.aRepository
  .withRevision("trunk", {
    backlog: { taken: [branchStory, trunkStory] },
    files: {
      [seedPath]: `# Seed\n\n${renderStorySection(branchStory)}`,
      [planPath]: "# Trunk plan\n",
    },
    storyStates: [
      {
        identity: branchStory.identity,
        href: branchStory.href,
        ...makeMe.aStoryPreparation
          .plannedIn("../slice-plans/092-branch/PLAN.md")
          .please(),
      },
    ],
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({
          name: "Yui",
          identity: branchStory.identity,
          mode: "story-branch",
          branch,
        })
        .please(),
      makeMe.anAgentProfile
        .executing({
          name: "Akiho",
          identity: trunkStory.identity,
          mode: "trunk",
        })
        .please(),
    ],
  })
  .withRevision("resolved", { files: { [planPath]: firstPlan } })
  .withRevision("advanced", { files: { [planPath]: nextPlan } })
  .please();

test("reads recorded plans only at heads verified by Git", async () => {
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
  const check = (watch: string) => read({ since: revision, watch });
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
