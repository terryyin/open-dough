// A project with six Taken cards whose distinct adding commits can occupy
// simultaneous GitHub owner turns.
import { agentIdentity } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import { agentNames } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-rotation.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { renderSlicePlan } from "../../Distribution/tests/support/published-plan.mjs";
import { materializeRepository } from "../../Distribution/tests/support/repository-fixture.mjs";
import type { RepositoryBuilder } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { describedRevisions } from "./describedRevisions.ts";
import { publishes } from "./support/fakeGitHub.ts";
import type { GhRequest } from "./support/ghRequest.ts";

const take = {
  name: "Fixture Developer",
  email: "fixture@example.test",
  date: "2026-10-07T08:55:00.000Z",
};

// Each Taken story's profile has its own adding commit.
export async function allocationTurnProject(name: string) {
  const titles = Array.from(
    Array(6).keys(),
    (index) => `${name} story ${String(index + 1)}`,
  );
  const seed = (index: number) =>
    `seeds/SEED-${String(900 + index)}-${name.toLowerCase()}.md`;
  const plan = (index: number) =>
    `slice-plans/${String(900 + index)}-${name.toLowerCase()}/PLAN.md`;
  const files: Record<string, string> = {
    ".planning/open-dough.json": "{}\n",
  };
  const taken = titles.map((title, index) =>
    makeMe.aBacklogEntry
      .with({
        identity: `SEED-${String(900 + index)}#story`,
        title,
        href: `${seed(index)}#story`,
      })
      .please(),
  );
  const countedPlan = renderSlicePlan(
    makeMe.aSlicePlan
      .with({
        slices: [
          makeMe.aPlanSlice
            .with({
              index: 1,
              name: "First slice",
              proof: "Read when its turn comes.",
            })
            .please(),
        ],
      })
      .please(),
    { heading: "Slices" },
  );
  taken.forEach((entry, index) => {
    files[`.planning/${seed(index)}`] = `# ${name}

${renderStorySection(entry, {
  goal: `${entry.title} is read once its turn comes.`,
})}`;
    files[`.planning/${plan(index)}`] = countedPlan;
  });
  const plans = makeMe.aRepository.withRevision("plans", {
    committer: take,
    backlog: { taken },
    files,
    storyStates: taken.map((entry, index) => ({
      identity: entry.identity,
      href: entry.href,
      ...makeMe.aStoryPreparation.plannedIn(`../${plan(index)}`).please(),
    })),
  });
  const names = agentNames.slice(0, titles.length);
  const history = taken
    .reduce<RepositoryBuilder<string>>((repo, story, index) => {
      const agent = names[index];
      if (agent === undefined) throw new Error("Missing fixture agent");
      return repo.withRevision(agent, {
        committer: take,
        agentProfiles: [
          makeMe.anAgentProfile
            .executing({ name: agent, identity: story.identity })
            .please(),
        ],
      });
    }, plans)
    .withRevision("published")
    .please();
  const {
    origin,
    revisions,
    trunkSha: revision,
    cleanup,
  } = await materializeRepository(history);
  const at = describedRevisions(history, revisions).published;
  if (at === undefined) throw new Error("Missing fixture publication");
  const published = publishes(
    {
      ...at,
      committed: Object.fromEntries(
        Array.from(taken.keys(), (index) => [
          `.planning/${plan(index)}`,
          new Date(take.date),
        ]),
      ),
    },
    { origin, revision },
  );
  const allocations = names.map((agent) => {
    const sha = revisions[agent];
    if (sha === undefined) throw new Error(`Missing allocation for ${agent}`);
    return { sha, path: `.planning/${agentIdentity(agent).path}` };
  });
  return {
    published,
    allocations,
    matches: (request: GhRequest) =>
      request.kind === "commit" &&
      allocations.some(({ sha }) => request.sha === sha),
    membership: { taken: titles, backlog: [] },
    cleanup,
  };
}
