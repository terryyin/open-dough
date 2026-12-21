// How a hosted refinement in Claude Code's cloud ends: its own clone's
// installed commands stage the release of its assignment beside the result and
// publish both to main as one commit.
import { pathToFileURL } from "node:url";
import type { RevisionFacts } from "../../Distribution/tests/support/repositoryTestData.mjs";
import {
  commitHosted,
  hostedBranch,
  hostedCommands,
  hostedWorkspace,
} from "./cloudHostedStart.ts";
import { git } from "../../dashboard/test-support/support/storyReviewWorktree.ts";

// Lands `revision` as the preparation of the story `identity`. `announced` is
// the revision on main its assignment was published as.
export async function landHostedPreparation(
  home: string,
  identity: string,
  announced: string,
  revision: RevisionFacts,
) {
  const workspace = hostedWorkspace(home);
  const { run, node, installed } = hostedCommands(home, "claude");
  const release = run("dough-story-refinement", "preparation-assignment.mjs", [
    "release",
    "--workspace",
    workspace,
    "--identity",
    identity,
    "--remote",
    "origin",
    "--target",
    "main",
  ]);
  await commitHosted(home, revision);
  // Dough Land's publisher is a function of the installed module.
  const publisher = pathToFileURL(
    installed("dough-execute-plan", "execution-increment-publication.mjs"),
  ).href;
  const landing = node([
    "--input-type=module",
    "--eval",
    `import { publishExecutionIncrement } from ${JSON.stringify(publisher)};
console.log(JSON.stringify(await publishExecutionIncrement(${JSON.stringify({
      workspace,
      branch: hostedBranch,
      previouslyPublishedBase: announced,
      targetRef: "refs/heads/main",
    })})));`,
  ]);
  return { release, landing, landed: git(workspace, "rev-parse", "HEAD") };
}
