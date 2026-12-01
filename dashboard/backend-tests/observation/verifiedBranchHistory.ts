import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../../Distribution/tests/support/published-seed.mjs";
import { integrationDeveloper } from "../../../Distribution/tests/support/repository-fixture.mjs";

const source = makeMe.aPublishedSource.openDough.please();
const branch = "story/recorded";
const otherBranch = "story/unrecorded";
const seedPath = ".planning/seeds/SEED-branch.md";
const planPath = ".planning/slice-plans/092-branch/PLAN.md";
const firstPlan = "# First branch plan\n\n## Slices\n";
const nextPlan = "# Updated branch plan\n\n## Slices\n";
const firstTime = "2026-09-23T08:30:00.000Z";
const nextTime = "2026-09-24T18:15:00.000Z";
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
  .withRevision("resolved", {
    files: { [planPath]: firstPlan },
    committer: { ...integrationDeveloper, date: firstTime },
  })
  .withRevision("advanced", {
    files: { [planPath]: nextPlan },
    committer: { ...integrationDeveloper, date: nextTime },
  })
  .withBranch(source.ref, "trunk")
  .withBranch(branch, "resolved")
  .withBranch(otherBranch, "advanced")
  .please();

export const verifiedBranchHistory = {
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
};
