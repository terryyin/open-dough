import { randomUUID } from "node:crypto";
import { expect, onTestFinished, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  hostedOutcomeBranch,
  hostedOutcomeMarker,
  hostedOutcomeMarkerPath,
  hostedOutcomeReceiptPath,
} from "../../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { updateRecord } from "../../server/launchRecordChanges.ts";
import { readableRecordsByProject } from "../../server/launchRecordStore.ts";
import {
  MachineSessionObservation,
  machineSessionInputs,
  observedMachineRecords,
} from "../../server/machineSessionObservation.ts";
import {
  appendConfiguredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { machineSessionsReadSchema } from "../../src/machineSessionsRevision.ts";
import { recentlyDoneSessionsInitialLimit } from "../../src/agentLaunch.ts";
import { noHistory } from "../../src/sessionHistory.ts";
import { publishBranch } from "../../test-support/committedOriginRepo.ts";
import { codexEndpoint } from "../../test-support/support/fakeCodex.ts";
import { routeOriginThroughHome } from "../../test-support/support/fixtureOriginRoute.ts";
import {
  keepLaunchStore,
  keptLaunchRecords,
} from "../../test-support/support/launchStore.ts";
import { opened } from "../review/verifiedOriginTrunkCase.ts";
import {
  codexRecord,
  startNativeCodexEndpoint,
} from "../support/codexObservationFixture.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  identity: "SEED-339#same-story",
  title: "Recognize saved sessions",
  source: source.id,
};
const finishedAt = new Date(Date.now() - 60_000).toISOString();
const before = new Date(Date.parse(finishedAt) - 60_000).toISOString();

function cloud(
  sessionId: string,
  reference = randomUUID(),
  state: "confirmed" | "uncertain" = "confirmed",
) {
  return {
    reference,
    record: makeMe.aLaunchRecord
      .refining(story)
      .inCodexSession({
        sessionId,
        location: "cloud",
        hostedOutcomeReference: reference,
      })
      .launchedAt(before)
      .withFirstInput({ state })
      .please(),
  };
}

function receipt(reference: string, outcome: "succeeded" | "failed") {
  return makeMe.aHostedOutcomeReceipt
    .with({
      version: 1,
      project: source.repository,
      story: story.identity,
      workflow: "refinement",
      launch: reference,
      outcome,
      observedAt: finishedAt,
    })
    .please();
}

function receiptBytes(reference: string, value: unknown) {
  return { [hostedOutcomeReceiptPath(reference)]: JSON.stringify(value) };
}

function machine() {
  const refresh = new ProjectRefresh({ reuseMs: () => 0 });
  const observation = new MachineSessionObservation(
    async () => {
      const kept = await readableRecordsByProject();
      return makeMe.aMachineAnswer
        .observing(...(await observedMachineRecords(kept, refresh)).records)
        .please();
    },
    machineSessionInputs,
    { waitMs: 10_000, reuseMs: 0 },
  );
  const viewer = new AbortController();
  onTestFinished(async () => {
    viewer.abort();
    observation.closeRevisionDelivery();
    await refresh.close();
  });
  return {
    async overview() {
      const answer = await observation.answerFor(
        {
          audience: "overview",
          history: { ...noHistory, latest: recentlyDoneSessionsInitialLimit },
          held: undefined,
          fresh: true,
        },
        viewer.signal,
      );
      const value: unknown = JSON.parse(answer.serialized);
      const parsed = machineSessionsReadSchema.parse(value);
      if ("unchanged" in parsed)
        throw new Error("Expected a complete overview");
      return parsed;
    },
    revisions(notices: string[]) {
      observation.subscribeRevision(viewer.signal, (revision) =>
        notices.push(revision),
      );
    },
  };
}

test("one verified outcome ref settles only exact confirmed launches and revisions, and the machine keeps those outcomes offline", async () => {
  const success = cloud("older-success");
  const failure = cloud("newer-failure");
  const question = cloud("awaiting-answer");
  const malformed = cloud("malformed-receipt");
  const unconfirmed = cloud("uncertain-launch", randomUUID(), "uncertain");
  const ambiguous = cloud("ambiguous-first");
  const duplicate = cloud("ambiguous-second", ambiguous.reference);
  const mismatches = [
    [cloud("wrong-story"), { story: "SEED-339#different-story" }],
    [cloud("wrong-project"), { project: "owner/different-project" }],
    [cloud("wrong-workflow"), { workflow: "execution" }],
    [cloud("wrong-reference"), { launch: question.reference }],
    [unconfirmed, {}],
    [ambiguous, {}],
  ] as const;
  const marker = {
    [hostedOutcomeMarkerPath]: hostedOutcomeMarker(source.repository),
  };
  const correct = {
    ...receiptBytes(success.reference, receipt(success.reference, "succeeded")),
    ...receiptBytes(failure.reference, receipt(failure.reference, "failed")),
    ...(Object.assign(
      {},
      ...mismatches.map(([{ reference }, fields]) =>
        receiptBytes(reference, {
          ...receipt(reference, "succeeded"),
          ...fields,
        }),
      ),
    ) as Record<string, string>),
    [hostedOutcomeReceiptPath(malformed.reference)]: "{not-json",
  };
  const { repository, home } = await opened(
    makeMe.aRepository
      .withRevision("trunk", { backlog: {} })
      .withRevision("unmarked", { files: correct })
      .withRevision("settled", { files: { ...marker, ...correct } })
      .withRevision("conflict", {
        files: receiptBytes(
          success.reference,
          receipt(success.reference, "failed"),
        ),
      })
      .withBranch(source.ref, "trunk")
      .withBranch(hostedOutcomeBranch, "unmarked")
      .please(),
    source,
  );
  onTestFinished(mountProjectConfiguration("development"));
  appendConfiguredProject(
    makeMe.aConfiguredProject
      .with({
        ...source,
        localPath: repository.origin,
      })
      .please(),
  );
  const native = await startNativeCodexEndpoint(home);
  native.observations.set("local", {
    status: { type: "active", activeFlags: [] },
    turns: [],
  });
  const local = codexRecord("local", codexEndpoint(native));
  const cloudRuns = [
    success,
    failure,
    question,
    malformed,
    duplicate,
    ...mismatches.map(([launch]) => launch),
  ];
  keepLaunchStore(home, {
    [source.id]: [...cloudRuns.map(({ record }) => record), local],
  });
  const viewer = machine();
  const notices: string[] = [];
  viewer.revisions(notices);
  const initial = await viewer.overview();
  expect(
    initial.records.every(({ hostedOutcome }) => hostedOutcome === undefined),
  ).toBe(true);

  publishBranch(
    repository.origin,
    hostedOutcomeBranch,
    repository.revisions.settled,
  );
  const settled = await viewer.overview();
  expect(settled.revision).not.toBe(initial.revision);
  expect(notices.at(-1)).toBe(settled.revision);
  const outcomes = settled.records.flatMap((record) => {
    const { session, hostedOutcome, doneAt } = record;
    if (hostedOutcome === undefined) return [];
    const { outcome, observedAt } = hostedOutcome;
    return [[session.sessionId, outcome, observedAt, doneAt]];
  });
  expect(outcomes).toEqual([
    ["older-success", "succeeded", finishedAt, undefined],
    ["newer-failure", "failed", finishedAt, undefined],
  ]);
  expect(settled.records.at(-1)?.sessionState).toEqual({
    kind: "available",
    availability: "loaded",
    activity: "working",
  });

  await expect(updateRecord(source.id, success.record)).resolves.toBe(true);
  publishBranch(
    repository.origin,
    hostedOutcomeBranch,
    repository.revisions.conflict,
  );
  expect((await viewer.overview()).revision).toBe(settled.revision);
  const stored = keptLaunchRecords(home, source.id);
  expect(stored.filter((record) => "hostedOutcome" in record)).toHaveLength(2);

  // The fixture home is outside any Git repository.
  routeOriginThroughHome(home, home, source.repository);
  const restarted = await machine().overview();
  expect(restarted.revision).toBe(settled.revision);
  expect(restarted.records).toEqual(settled.records);
});
