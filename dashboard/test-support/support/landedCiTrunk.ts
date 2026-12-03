// Named trunk revisions and the landings the Dashboard records against them.
// Code can build; the case serves any run at a planning-only change. Live runs
// and proofs are served through ./landedCiTrunkRuns.ts.

import path from "node:path";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import type { CiRunAnswer } from "./baseCiActions.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";
import { minutesAgo, storyLandingRecord } from "./landedCiHistory.ts";
import { serveTrunkRuns, type TrunkProofs } from "./landedCiTrunkRuns.ts";
import { keepLaunchRecords } from "./launchStore.ts";
import type { StartOrigin } from "./startOrigin.ts";
import { comparisonCiWorkflow } from "./storyCiComparisonWorkflows.ts";

export {
  answeredRun,
  passedBetween,
  passedFrom,
  runningFrom,
  serveTrunkRuns,
  trunkActions,
  trunkRun,
  usableProofOf,
  type AttemptJobs,
  type TrunkProofs,
} from "./landedCiTrunkRuns.ts";

// One change on trunk: a code change CI builds, a planning change whose
// own run, if any, the case serves, or trunk's CI workflow, whose push runs ignore changes under `.planning/`
// and `docs/` (./storyCiComparisonWorkflows.ts).
type TrunkChange = {
  readonly title: string;
  readonly kind: "code" | "planning" | "ci-workflow";
};

// The file `change` writes, and what it writes there.
function changedFile({ title, kind }: TrunkChange): readonly [string, string] {
  if (kind === "ci-workflow")
    return [".github/workflows/ci.yml", comparisonCiWorkflow];
  return [
    kind === "planning" ? `.planning/${title}.md` : `${title}.txt`,
    `${title}\n`,
  ];
}

// Trunk's `runs` and their CI proof served as the case has them at each
// read (`serveTrunkRuns`), and `landings` recorded as executions in the
// machine's launch records, before a collecting server starts.
export function recordedOnTrunk(
  origin: StartOrigin,
  github: FakeGitHub,
  landings: readonly Parameters<typeof storyLandingRecord>[0][],
  runs: () => readonly CiRunAnswer[],
  proofs: () => TrunkProofs = () => ({}),
): void {
  serveTrunkRuns(github, origin, runs, { proofs });
  keepLaunchRecords(
    path.join(origin.machine, "home"),
    landings.map((each) => storyLandingRecord(each, "execution")),
  );
}

// Starting trunk revisions, ordered from oldest to newest.
export function landedTrunkRepository(
  changes: readonly TrunkChange[],
  base: RepositoryBuilder<string> = makeMe.aRepository.withRevision("base"),
) {
  return changes
    .reduce((history, change) => {
      const [file, content] = changedFile(change);
      return history.withRevision(change.title, {
        message: `Land ${change.title}`,
        files: { [file]: content },
      });
    }, base)
    .please();
}

// Recorded landings at the named revisions, one per minute up to a minute ago.
export function landedTrunk(origin: StartOrigin, landed: readonly string[]) {
  const revision = (title: string) => origin.revision(title);
  const landings = landed.map((title, index) => {
    const minutes = landed.length - index;
    return {
      title,
      revision: revision(title),
      receipt: `bbbbbbbb-0000-4000-8000-0000000000${String(minutes).padStart(2, "0")}`,
      at: minutesAgo(minutes),
    };
  });
  const landing = (title: string) => {
    const found = landings.find((each) => each.title === title);
    if (found === undefined) throw new Error(`No landing ${title}.`);
    return found;
  };
  return {
    revision,
    landing,
    landings,
  };
}
