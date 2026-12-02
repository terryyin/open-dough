// An owning merge whose parents each hold story commits the other lacks has no
// known story side, so its directory-rename suggestion is not dismissed as an
// untouched trunk path: the conflict stays mixed work.
import { execFileSync, spawnSync } from "node:child_process";
import { expect, onTestFinished, test } from "vitest";
import { mergeTreeOutput } from "../../server/mergeTreeOutput.ts";
import { publishedStoryHistory } from "../../server/publishedStoryHistory.ts";
import { owningMergeEdits } from "../../server/storyCompletedMergeEdits.ts";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../../Distribution/tests/support/repository-fixture.mjs";

const otherProfile = '{"agent":"other"}\n';

// The story moves `agents/` to `profiles/` on its branch while trunk adds a
// profile under `agents/` and carries story work of its own. The owning merge
// takes the story branch first and keeps trunk's profile where trunk put it.
const history = makeMe.aRepository
  .withRevision("base", {
    files: { "agents/only.json": '{"agent":"only"}\n' },
    backlog: null,
  })
  .withRevision("story move", {
    parents: ["base"],
    files: { "profiles/only.json": '{"agent":"only"}\n' },
    remove: ["agents/only.json"],
  })
  .withRevision("trunk profile", {
    parents: ["base"],
    files: { "agents/other.json": otherProfile },
  })
  .withRevision("story on trunk", {
    parents: ["trunk profile"],
    files: { "own.txt": "story work on trunk\n" },
  })
  .withRevision("merge", {
    parents: ["story move", "story on trunk"],
    files: {
      "agents/other.json": otherProfile,
      "own.txt": "story work on trunk\n",
    },
  })
  .please();

async function integration() {
  const checkout = await materializeLocalCheckout(undefined, history);
  onTestFinished(checkout.cleanup);
  const cwd = checkout.integration;
  const {
    merge,
    "story move": first,
    "story on trunk": second,
  } = checkout.revisions;
  // Git's automatic merge of the declared parents, as the review reads it.
  const automatic = mergeTreeOutput(
    spawnSync(
      "git",
      ["merge-tree", "--write-tree", "--name-only", "-z", first, second],
      { cwd, encoding: "utf8" },
    ).stdout,
  );
  if (automatic === undefined) throw new Error("No automatic merge tree");
  const resolved = execFileSync(
    "git",
    ["diff", "--name-only", "--no-renames", automatic.tree, merge],
    { cwd, encoding: "utf8" },
  )
    .trim()
    .split("\n");
  return { cwd, merge, first, second, automatic, resolved };
}

test("an owning merge with story commits on both parents keeps a directory-rename conflict mixed", async () => {
  const { cwd, merge, first, second, automatic, resolved } =
    await integration();
  expect([...automatic.inseparable]).toEqual(["profiles/other.json"]);
  const call = { cwd, maxBuffer: 1024 * 1024 };
  const decompose = (storyCommits: string[]) =>
    owningMergeEdits(
      merge,
      [first, second],
      automatic,
      resolved,
      storyCommits,
      call,
      publishedStoryHistory(call),
    );
  // Known story side: the suggested move is trunk's untouched profile.
  expect(await decompose([first])).toEqual({ conflicts: [] });
  const unknown = await decompose([first, second]);
  expect(unknown.conflicts).toEqual(["profiles/other.json"]);
});
