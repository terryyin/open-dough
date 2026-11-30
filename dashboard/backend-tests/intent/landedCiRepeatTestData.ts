import path from "node:path";
import { repeatLedgerFacts } from "../../../Distribution/tests/support/ciFollowUpLedgerFacts.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  completionRevision,
  queuedRepositoryWithTakenStoryA,
  storyA,
  storyB,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import {
  integrationDeveloper,
  prepareRepository,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import { readFollowUps } from "../../server/ciFollowUpStore.ts";
import type { LaunchLanding } from "../../src/launchLanding.ts";
import { configuredFixtureProject } from "../support/fixtureProject.ts";
import { proofOf } from "./landedCiRepeatGithubEvidence.ts";

export const source = makeMe.aPublishedSource.openDough.please();
export const workflow = "ci.yml";
const target = `refs/heads/${source.ref}`;
const agent = "Yui";
export const takenRepeatStory = () =>
  queuedRepositoryWithTakenStoryA({
    agent,
    committer: integrationDeveloper,
  });
export const repeatStoryCompletion = completionRevision({
  story: storyA,
  queued: [storyB],
  developer: integrationDeveloper.name,
  completedAt: "2026-11-10T00:00:00.000Z",
  agent,
});
const completionStory = takenRepeatStory()
  .withRevision("completion", repeatStoryCompletion)
  .please();

export function preparePublishedRepeatLanding() {
  return prepareRepository(completionStory);
}

export async function publishedRepeatLanding(
  seconds: number,
  averageSeconds: number,
) {
  const { repository: checkout, home } =
    await configuredFixtureProject(completionStory);
  const { taken: base, completion: revision } = checkout.revisions;
  const landing = makeMe.aLaunchLanding
    .capturedFrom({
      repository: path.join(checkout.integration, ".git"),
      identity: storyA.identity,
    })
    .comparing({ base, revision })
    .deliveredAs({
      delivery: "33333333-3333-4333-8333-333333333333",
      receipt: "cccccccc-0000-4000-8000-000000000071",
    })
    .receivedAt("2026-11-10T06:00:00.000Z")
    .please();
  return {
    home,
    landing,
    ...repeatLandingEvidence(landing, seconds, averageSeconds),
  };
}

export function repeatLandingEvidence(
  landing: LaunchLanding,
  seconds: number,
  averageSeconds: number,
) {
  const { base, revision } = landing;
  const facts = repeatLedgerFacts({
    run: 71,
    seconds,
    averageSeconds,
    submission: { kind: "accepted" },
    revision,
    repository: source.repository,
  });
  const priors = [1, 2, 3, 4, 5].map((runId, index) => {
    const priorRevision = runId.toString(16).padStart(40, "0");
    const date = `2026-11-09T0${String(index)}:00:00.000Z`;
    return {
      runId,
      revision: priorRevision,
      date,
      key: `run/${String(runId)}/1`,
    };
  });
  const history = makeMe.aLandedCiHistory.inTrunkOrder([
    ...priors.map((prior) => prior.revision),
    revision,
  ]);
  for (const prior of priors) {
    const receipt = `bbbbbbbb-0000-4000-8000-${String(prior.runId).padStart(12, "0")}`;
    history
      .measuredLanding({
        ...makeMe.aLaunchLanding
          .comparing({ base, revision: prior.revision })
          .deliveredAs({ delivery: landing.delivery, receipt })
          .receivedAt(prior.date)
          .please(),
        runId: prior.runId,
        startedAt: prior.date,
        completedAt: new Date(
          Date.parse(prior.date) + averageSeconds * 1000,
        ).toISOString(),
      })
      .proofFor(
        prior.key,
        proofOf({
          revision: prior.revision,
          runId: prior.runId,
          runAttempt: 1,
        }),
      );
  }
  const build = makeMe.aKeptBuild
    .with({
      ...facts.request.original,
      proof: proofOf({ revision, runId: 71, runAttempt: 1 }),
      proofPending: false,
    })
    .please();
  const date = build.startedAt;
  if (date === undefined) throw new Error("Expected an original attempt start");
  const selected = { key: "run/71/1", date, ms: seconds * 1000 };
  const original = makeMe.aCiRepeatRequest
    .with({
      ...facts.request,
      workflowId: 7001,
      original: build,
      reference: {
        ...facts.request.reference,
        selected,
        medianMs: averageSeconds * 1000,
        evidence: [
          ...priors.map(({ key, date }) => ({
            key,
            date,
            ms: averageSeconds * 1000,
            status: "included" as const,
          })),
          { ...selected, status: "selected" },
        ],
      },
    })
    .please();
  if (original.provider !== "github")
    throw new Error("Expected a GitHub request");
  const priorHistory = history.please();
  return {
    priorHistory,
    history: history.recording(landing, selected.key, build).please(),
    original,
  };
}

export function savedRequestEntry(
  run: number,
  seconds: number,
  averageSeconds: number,
) {
  const { landing, request } = repeatLedgerFacts({
    run,
    seconds,
    averageSeconds,
    submission: { kind: "accepted" },
    revision: run.toString(16).padStart(40, "0"),
    repository: source.repository,
  });
  return makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      revision: landing.revision,
      target,
      receipts: [landing.receipt],
      eligible: true,
      request,
    })
    .please();
}

export async function readRepeatLedger(home: string) {
  const read = await readFollowUps(home);
  if (read.kind !== "document")
    throw new Error("The kept ledger was unreadable");
  return read.document;
}
