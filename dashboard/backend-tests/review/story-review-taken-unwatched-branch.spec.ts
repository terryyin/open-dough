import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, expect, test } from "vitest";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import { knownSource } from "../../server/sessionAdmission.ts";
import { prepareRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import { takenBranchContributionHistory } from "../../test-support/support/takenBranchContributionHistory.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { branch, git } from "../../test-support/support/storyReviewWorktree.ts";
import { yui } from "../../test-support/support/storyReviewTrunkCommits.ts";
import { publishedStory } from "./takenStoryReviewCase.ts";
import {
  heldUploadPack,
  readUntilClosed,
  signalFifo,
} from "./verifiedOriginTrunkCase.ts";

beforeAll(() => prepareRepository(takenBranchContributionHistory()));

// Origin's trunk no longer lists the story as Taken, so the Board does not
// watch its branch, while the story's live profile still claims it.
function unlistTakenStory(fixture: string, origin: string, backlog: string) {
  const clone = path.join(fixture, "unlisting");
  git(fixture, "clone", "--quiet", origin, clone);
  const text = readFileSync(path.join(clone, backlog), "utf8");
  const [before = "", rest = ""] = text.split("## Taken\n\n");
  const after = rest.slice(rest.indexOf("## Backlog list"));
  makeMe
    .theWorkspace(clone)
    .writeAt(backlog, `${before}## Taken\n\n${after}`)
    .please();
  git(clone, "add", "--", backlog);
  git(
    clone,
    "-c",
    `user.name=${yui.agent}`,
    "-c",
    `user.email=${yui.email}`,
    "commit",
    "--quiet",
    "-m",
    "Unlist the Taken story",
  );
  git(clone, "push", "--quiet", "origin", "HEAD:main");
}

test("a Taken branch the Board does not watch opens at its required head and reads a file with no remote request", async () => {
  const story = await publishedStory();
  const source = knownSource(story.subject.source);
  unlistTakenStory(story.fixture, story.origin, source.backlogPath);

  const opened = await story.open();

  expect(opened).toMatchObject({ kind: "published-taken", head: story.head });
  const recorded = await boardConfirmation(
    story.reviewRepository(),
    source.ref,
  );
  expect(recorded?.branches ?? []).not.toContainEqual(
    expect.objectContaining({ branch }),
  );
  story.moveOrigin();
  await expect(story.readFile(opened)).resolves.toMatchObject({
    kind: "diff",
    printed: expect.stringContaining("+first") as unknown,
  });
});

test("a required branch that moves during the shared transfer keeps the Taken Review at its former kept head and the advanced confirmation, with a notice naming that branch", async () => {
  const story = await publishedStory();
  const source = knownSource(story.subject.source);
  unlistTakenStory(story.fixture, story.origin, source.backlogPath);
  const pack = heldUploadPack(
    story.fixture,
    story.reviewRepository(),
    story.origin,
    { heldFrom: 6 },
  );
  await expect(story.open()).resolves.toMatchObject({ head: story.head });
  const former = await story.confirmedAt();
  story.advance("racing\n");

  const held = readUntilClosed(pack.heldFifo);
  const opening = story.open();
  await expect(held).resolves.toBe("held\n");
  story.advance("later\n");
  await signalFifo(pack.releaseFifo, true);
  const opened = await opening;

  const advanced = await story.confirmedAt();
  expect(advanced).not.toEqual(former);
  expect(opened).toMatchObject({
    kind: "published-taken",
    head: story.head,
    syncFailure: {
      problem: `origin's ${branch} could not be verified`,
      lastSyncedAt: advanced,
    },
  });
  await expect(story.readFile(opened)).resolves.toMatchObject({
    kind: "diff",
    printed: expect.stringContaining("+first") as unknown,
  });
});
