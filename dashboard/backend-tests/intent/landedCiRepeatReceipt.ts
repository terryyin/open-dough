import path from "node:path";
import { git } from "../../../Distribution/src/skills/dough-execute-plan/scripts/publication-git.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  storyA,
  storyB,
  takeRevision,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import {
  integrationDeveloper,
  prepareRepository,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import { followUpKey } from "../../server/ciFollowUpStore.ts";
import type { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import { githubRepeatProvider } from "../../server/ciFollowUpGithubProvider.ts";
import { landingCompletesStory } from "../../server/completedStoryCapture.ts";
import { collectProjectLandedCi } from "../../server/landedCiCollection.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
import { keepAttempt } from "../../server/launchAttemptStore.ts";
import { deliverLanding } from "../../server/launchLandingReporting.ts";
import { replaceRecords } from "../../server/launchRecordDocument.ts";
import { keptSession } from "../../server/launchRecordStore.ts";
import type { LaunchLanding } from "../../src/launchLanding.ts";
import {
  caseRefresh,
  configuredFixtureProject,
} from "../support/fixtureProject.ts";
import { dashboardReporting } from "../support/publisherDashboardOrigin.ts";
import {
  heldGithubReads,
  heldRepeatProof,
  proofOf,
  type GithubEvidence,
} from "./landedCiRepeatGithubEvidence.ts";
import {
  repeatLandingEvidence,
  repeatStoryCompletion,
  source,
  takenRepeatStory,
  workflow,
} from "./landedCiRepeatTestData.ts";

const branch = "repeat-story-completion";

function receiptHistory(story: typeof storyA) {
  const taken = takenRepeatStory();
  if (story.identity === storyA.identity)
    return taken
      .withWorkspace(branch, { from: "taken" })
      .withUnpublishedRevision("completion", repeatStoryCompletion)
      .please();
  const anotherTake = takeRevision({
    story: storyB,
    queued: [],
    agent: "Ai",
    committer: integrationDeveloper,
  });
  return taken
    .withRevision("another-take", anotherTake)
    .withWorkspace(branch, { from: "another-take" })
    .withUnpublishedRevision("completion", {
      ...repeatStoryCompletion,
      backlog: anotherTake.backlog,
    })
    .please();
}

export function prepareRepeatReceiptLaunch() {
  return prepareRepository(receiptHistory(storyA));
}

// A completed story in a real launch worktree and a matching
// retained launch. The receipt and its ledger entry still need to be written.
export async function repeatReceiptLaunch(story = storyA) {
  const { repository: checkout, home } = await configuredFixtureProject(
    receiptHistory(story),
  );
  const { integration: repository, execution: workspace } = checkout;
  if (workspace === undefined) throw new Error("Missing the launch worktree");
  const { taken, completion: revision } = checkout.revisions;
  const base =
    story.identity === storyA.identity
      ? taken
      : checkout.revisions["another-take"];
  const reporting = dashboardReporting;
  const record = makeMe.aLaunchRecord
    .executing({ identity: story.identity, title: story.title })
    .inClaudeSession({ sessionId: "ci-follow-up-receipt" })
    .reportingThrough(reporting)
    .please();
  const authority = makeMe.aLandingAuthority
    .ofRepository(path.join(repository, ".git"))
    .inWorktree({ workspace, branch })
    .forStory(story.identity)
    .please();
  await keepAttempt(
    makeMe.anAcceptedAttempt
      .withId(reporting.reference)
      .executing({
        identity: story.identity,
        title: story.title,
        host: record.session.host,
      })
      .reportingTo(reporting.origin)
      .capturingLanding({ reporting, landingRepository: authority })
      .please(),
  );
  await replaceRecords(() => ({ [source.id]: [record] }));
  const submission = makeMe.aLandingSubmission
    .forLaunch({
      host: record.session.host,
      reference: reporting.reference,
      identity: story.identity,
    })
    .comparing({ base, revision })
    .please();
  return { home, repository, workspace, record, submission, reporting };
}

export async function repeatReceiptPass(
  launch: Awaited<ReturnType<typeof repeatReceiptLaunch>>,
  seconds: number,
) {
  const { home, record } = launch;
  const landing = (await keptSession(source.id, record.session))?.landing;
  if (landing === undefined) throw new Error("No recorded landing");
  const { priorHistory, original } = repeatLandingEvidence(
    landing,
    seconds,
    100,
  );
  await updateProjectHistory(source.id, () => priorHistory, home);
  await collectReceiptBuild(
    { ...launch, landing },
    new Map([[71, { original }]]),
  );
  const history = await keptLandedCiHistory(source.id, home);
  return {
    home,
    landing,
    history,
    original,
    key: followUpKey(source.id, landing),
  };
}

export async function collectReceiptBuild(
  kept: { home: string; repository: string; landing: LaunchLanding },
  runs: ReadonlyMap<number, GithubEvidence>,
) {
  const { home, repository, landing } = kept;
  await collectProjectLandedCi(
    {
      source,
      receipts: [landing],
      repository,
      home,
      stopped: new AbortController().signal,
      refresh: caseRefresh(),
    },
    {
      runs: { github: heldGithubReads(runs) },
      proofs: {
        artifact: (...[, subject]) => Promise.resolve(proofOf(subject)),
      },
    },
  );
}

// Publish and record one real receipt for cases that start from recorded state.
export async function recordRepeatReceipt(story = storyA) {
  const launch = await repeatReceiptLaunch(story);
  await deliverLanding(launch.submission, launch.reporting.origin, "prepare");
  await git(
    launch.workspace,
    "push",
    "--quiet",
    "origin",
    "HEAD:refs/heads/main",
  );
  await deliverLanding(launch.submission, launch.reporting.origin, "record");
  const landing = (await keptSession(source.id, launch.record.session))
    ?.landing;
  if (landing === undefined) throw new Error("No recorded landing");
  return { ...launch, landing };
}

export async function collectedReceipt(seconds = 105, story = storyA) {
  const launch = await recordRepeatReceipt(story);
  return { ...launch, ...(await repeatReceiptPass(launch, seconds)) };
}

export function repeatPassInputs(
  kept: Pick<Awaited<ReturnType<typeof repeatReceiptPass>>, "history" | "home">,
  runs: ReadonlyMap<number, GithubEvidence>,
  services: Pick<Parameters<typeof githubRepeatProvider>[2], "repeat"> &
    Partial<Pick<Parameters<typeof githubRepeatProvider>[2], "readProof">>,
  signal = new AbortController().signal,
): Parameters<typeof collectCiFollowUps>[0] {
  const provider = githubRepeatProvider(source, workflow, {
    ...services,
    gh: heldGithubReads(runs),
    readProof: services.readProof ?? heldRepeatProof,
  });
  return {
    ...kept,
    source,
    signal,
    configuredProvider: () => provider,
    retainedProvider: () => provider,
    matchesStoryCompletion: async (identity, capture, stopped) =>
      (await landingCompletesStory(
        source,
        identity,
        capture,
        { remote: capture.remote, target: source.ref },
        stopped,
      )) === "matched",
  };
}
