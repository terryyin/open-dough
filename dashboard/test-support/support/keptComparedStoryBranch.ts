// A completed Story Branch history materialized once by the worker. Cases
// get private origins from that description and serve their own CI answers.
import type { Fixtures } from "@playwright/test";
import { keepPublishedStory } from "./keptPublishedStory.ts";
import type { StartOriginFixtures } from "./startOrigin.ts";
import type { StartRepository } from "./startOriginPreparation.ts";
import { comparedStoryBranchRepository } from "./storyCiComparisonDoneFixture.ts";

export function prepareKeptComparedStoryBranch(): Promise<StartRepository> {
  return keepPublishedStory(comparedStoryBranchRepository());
}

// What a test extends itself with (`test.extend(…)`) so that each case's
// origin starts from the worker's kept compared history, after whatever the
// test's own `originRepository` waits for. Only the case's own fixture is
// overridden, so its specs share a worker with every other page spec.
export const startingFromKeptComparedStoryBranch: Fixtures<
  object,
  object,
  Pick<StartOriginFixtures, "originRepository">,
  { keptComparedStoryBranch: StartRepository }
> = {
  originRepository: async (
    { originRepository, keptComparedStoryBranch },
    use,
  ) => {
    await Promise.resolve(originRepository);
    await use(keptComparedStoryBranch);
  },
};
