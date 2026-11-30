// Story A's published landing and its measured priors as the machine keeps
// them before the browser reads its accepted or settled repeat request.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { CiProofEntry } from "../../src/ciProof.ts";
import { machineHome } from "../machineLaunchRecords.ts";
import {
  keptAttempt,
  serveRepeatRun,
  storyLandingRun,
} from "./ciFollowUpRepeatRun.ts";
import { heldAt, type AtStage } from "./ciFollowUpRepeatStage.ts";
import { keepFollowUpEntries } from "./ciFollowUpScenario.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";
import {
  keptPriors,
  keptProofOf,
  landingsNoRepositoryHolds,
  type ExcludedPrior,
} from "./ciFollowUpKeptPriors.ts";
import { keptStoryCompletion } from "./keptPublishedStory.ts";
import { keepLandedCiHistory, minutesAgo } from "./landedCiHistory.ts";
import { commonGitDir, git } from "./launchLanding.ts";
import { keepMoreLaunchRecords } from "./launchStore.ts";
import { queuedIdentity, type StartOrigin } from "./startOrigin.ts";

// What a case states of Story A's landing: measured by `run`, whose first
// attempt passed in `seconds`, after five prior landings whose builds each
// passed in `averageSeconds`. `excludedPrior` is a sixth prior landing, the
// latest, whose build the frozen reference excludes. `proof` are the entries
// the CI proof of each of the run's attempts counts, where a case reads them.
export type RepeatLandingFacts = {
  readonly run: number;
  readonly seconds: number;
  readonly averageSeconds: number;
  readonly excludedPrior?: ExcludedPrior;
  readonly proof?: readonly CiProofEntry[];
};

// The landing of Story A, published as completed on the trunk the origin
// started from (./keptPublishedStory.ts), as the machine keeps it at the
// stage `facts` state: recorded for the story's execution and measured as
// they state, every build with its CI proof; the story's receipt admitted by
// this machine, which recorded it. Answers the provider's facts at the run.
export async function keepRepeatLanding(
  origin: StartOrigin,
  github: FakeGitHub,
  facts: RepeatLandingFacts & AtStage,
) {
  const { run, seconds, averageSeconds, excludedPrior } = facts;
  const home = machineHome(origin.machine);
  const target = "refs/heads/main";
  const completion = await keptStoryCompletion(origin);
  const capture = makeMe.aLaunchLanding
    .capturedFrom({
      repository: commonGitDir(origin.project),
      identity: queuedIdentity,
    })
    .forLaunch(`11111111-0000-4000-8000-${String(run).padStart(12, "0")}`)
    .deliveredAs({
      delivery: "33333333-3333-4333-8333-333333333333",
      receipt: `cccccccc-0000-4000-8000-${String(run).padStart(12, "0")}`,
    })
    .comparing({
      base: git(origin.project, "rev-parse", `${completion}^`),
      revision: completion,
    })
    .receivedAt(new Date().toISOString())
    .please();
  const priors = keptPriors(
    landingsNoRepositoryHolds(excludedPrior === undefined ? 5 : 6),
    averageSeconds,
    target,
    excludedPrior,
  );
  const provider = storyLandingRun(completion, run, seconds);
  const key = `run/${String(run)}/1`;
  const { workflowId } = provider.original;
  if (workflowId === undefined)
    throw new Error("A story landing's run names its workflow.");
  // The build the machine keeps of an attempt as the provider has it.
  const kept = (attempt: typeof provider.original) =>
    keptAttempt(
      attempt,
      keptProofOf(
        { revision: completion, runId: run, runAttempt: attempt.attempt ?? 1 },
        facts.proof,
      ),
    );
  const original = kept(provider.original);
  let repeat: typeof original | undefined;
  if (facts.stage === "settled request") {
    provider.setRepeat({ seconds: facts.repeatSeconds });
    repeat = kept(provider.latest());
  }
  const history = priors
    .measuredIn(makeMe.aLandedCiHistory)
    .recording(capture, key, original)
    .inTrunkOrder([...priors.revisions, completion]);
  await keepLandedCiHistory(home, history.please());
  keepMoreLaunchRecords(home, [
    ...priors.records,
    makeMe.aLaunchRecord
      .executing({ identity: queuedIdentity, title: "Story A" })
      .launchedAt(minutesAgo(1))
      .withLanding(capture)
      .please(),
  ]);
  const entry = makeMe.aCiFollowUpEntry
    .with({
      project: "open-dough",
      revision: completion,
      target,
      identity: queuedIdentity,
      receipts: [capture.receipt],
      eligible: true,
      capture,
      ...heldAt(facts.stage, {
        original,
        workflowId,
        reference: priors.referenceFor(completion, {
          key,
          date: original.startedAt,
          ms: seconds * 1000,
        }),
        job: provider.job,
        ...(repeat === undefined ? {} : { repeat }),
      }),
    })
    .please();
  serveRepeatRun(github, origin, provider);
  await keepFollowUpEntries({ home }, [entry]);
  return {
    completion,
    provider: (asked: number) => {
      if (asked !== run)
        throw new Error(`No kept landing names run ${String(asked)}.`);
      return provider;
    },
  };
}
