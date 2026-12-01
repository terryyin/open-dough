import { mkdtempSync, rmSync } from "node:fs";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchMachineBuilder } from "../../../Distribution/tests/support/launchMachineBuilder.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAccept.ts";
import * as baseCi from "../../server/baseCiJudgment.ts";
import * as checkoutChanges from "../../server/executionCheckoutChanges.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import type { Acceptance, AgentLaunchRequest } from "../../src/agentLaunch.ts";
import type { LaunchRecord } from "../../src/launchRecord.ts";
import { contextInput, readableCatalog } from "./storyFollowUpInput.ts";

const source = makeMe.aPublishedSource.openDough.please();
const story = {
  source: source.id,
  identity: "SEED-052#open",
  title: "Open story",
};
const openExecution = () => makeMe.aLaunchRecord.executing(story);
const badRecords = "{ not launch records";
const explanationOf = (answer: Acceptance) =>
  "explanation" in answer ? answer.explanation : undefined;

// Start admission on a composed machine keeping no attempt and no start; its
// checkout and attachment folder are private to the case.
async function admission(
  compose: (machine: LaunchMachineBuilder) => LaunchMachineBuilder,
) {
  const folder = mkdtempSync(path.join(tmpdir(), "dough-open-story-"));
  const machine = compose(
    (await makeMe.aLaunchMachine).checkingOut(folder).attachingIn(folder),
  ).please();
  const owner = new LaunchAttemptOwner();
  onTestFinished(async () => {
    owner.close();
    try {
      await owner.drain();
    } finally {
      vi.restoreAllMocks();
      rmSync(folder, { recursive: true, force: true });
    }
  });

  vi.spyOn(baseCi, "judgeBranchCi").mockResolvedValue({
    state: "pass",
    revision: "a1".repeat(20),
    subject: "Passing origin",
    laterWithoutResult: 0,
  });
  vi.spyOn(checkoutChanges, "existingChanges").mockResolvedValue(undefined);
  const run = vi.fn<AttemptRun>(() =>
    Promise.resolve({
      kind: "failed",
      reason: "refused",
      explanation: "The test stops the launch after admission.",
    }),
  );
  const accept = (request: AgentLaunchRequest) =>
    acceptLaunchRequest(
      owner,
      source,
      request,
      run,
      () => {
        throw new Error("Unexpected continuation.");
      },
      new ProjectRefresh(),
      undefined,
      machine,
      contextInput(readableCatalog(story).catalogRead),
    );

  const initialAttempts = await machine.attempts.keptAttempts();
  const initialRecords = await machine.readableRecordsByProject();
  async function expectNoAdmission() {
    expect(run).not.toHaveBeenCalled();
    expect(await machine.attempts.keptAttempts()).toEqual(initialAttempts);
    expect(await machine.readableRecordsByProject()).toEqual(initialRecords);
  }
  return { machine, accept, run, expectNoAdmission };
}

test.each([
  {
    name: "execution",
    request: makeMe.aLaunchRequest.executing(story).please(),
  },
  {
    name: "refinement",
    request: makeMe.aLaunchRequest.refining(story).please(),
  },
  {
    name: "one-shot refinement",
    request: makeMe.aLaunchRequest
      .refining(story)
      .withPolicy({
        tracking: "one-shot",
        workspace: "isolated",
        landing: "review",
      })
      .please(),
  },
  {
    name: "execution in the default checkout",
    request: makeMe.aLaunchRequest
      .executing(story)
      .withPolicy({
        tracking: "standard",
        workspace: "default-checkout",
        landing: "review",
      })
      .please(),
  },
])("refuses $name while the story has an open session", async ({ request }) => {
  const boundary = await admission((machine) =>
    machine.withRecords({ [source.id]: [openExecution().please()] }),
  );

  expect(await boundary.accept(request)).toMatchObject({
    kind: "failed",
    reason: "session-open",
  });
  await boundary.expectNoAdmission();
});

test.each([
  {
    name: "a different story",
    request: makeMe.aLaunchRequest
      .executing({ ...story, identity: "SEED-053#other", title: "Other story" })
      .please(),
  },
  { name: "an ad hoc launch", request: makeMe.aLaunchRequest.adHoc().please() },
])("an open story still allows $name to start", async ({ request }) => {
  const boundary = await admission((machine) =>
    machine.withRecords({ [source.id]: [openExecution().please()] }),
  );

  expect(await boundary.accept(request)).toHaveProperty("kind", "accepted");
  expect(boundary.run).toHaveBeenCalledOnce();
  expect(boundary.run.mock.calls[0]?.[0].request).toMatchObject(request);
});

test("a locally Done session and a matching open session in another project allow a start", async () => {
  const other = "other-project";
  const boundary = await admission((machine) =>
    machine.withRecords({
      [source.id]: [openExecution().markedDone().please()],
      [other]: [
        makeMe.aLaunchRecord.executing({ ...story, source: other }).please(),
      ],
    }),
  );

  expect(
    await boundary.accept(makeMe.aLaunchRequest.executing(story).please()),
  ).toHaveProperty("kind", "accepted");
  expect(boundary.run).toHaveBeenCalledOnce();
});

test.each([
  {
    record: openExecution()
      .inCodexSession({ sessionId: "open-thread" })
      .please(),
  },
  {
    record: openExecution()
      .inCursorSession({
        sessionId: "cccccccc-0000-4000-8000-000000000003",
        continuation: { workspace: "/tmp" },
      })
      .please(),
  },
])(
  "an open $record.session.host session blocks starts across hosts until deleted",
  async ({ record }) => {
    const kept: Record<string, readonly LaunchRecord[]> = {
      [source.id]: [record],
    };
    const boundary = await admission((machine) => machine.withRecords(kept));
    const request = makeMe.aLaunchRequest.executing(story).please();
    const matchingHost = makeMe.aLaunchRequest
      .executing({ ...story, host: record.session.host })
      .please();

    for (const start of [request, matchingHost]) {
      expect(await boundary.accept(start)).toMatchObject({
        kind: "failed",
        reason: "session-open",
      });
    }
    await boundary.expectNoAdmission();

    kept[source.id] = [];
    expect(await boundary.accept(request)).toHaveProperty("kind", "accepted");
    expect(boundary.run).toHaveBeenCalledOnce();
  },
);

test.each([
  {
    name: "a story start",
    request: makeMe.aLaunchRequest.executing(story).please(),
  },
  { name: "an ad hoc start", request: makeMe.aLaunchRequest.adHoc().please() },
])(
  "unreadable attempts answer unreadable evidence for $name",
  async ({ request }) => {
    const boundary = await admission((machine) =>
      machine.withUnreadableAttempts(),
    );

    const answer = await boundary.accept(request);
    expect(answer).toMatchObject({ kind: "failed", reason: "unrecorded" });
    expect(explanationOf(answer)).toContain("launch evidence");
    await boundary.expectNoAdmission();
  },
);

test("refuses a story start when its launch records are unreadable", async () => {
  const boundary = await admission((machine) =>
    machine.withRecordDocument({ text: badRecords }),
  );

  const answer = await boundary.accept(
    makeMe.aLaunchRequest.executing(story).please(),
  );
  expect(answer).toMatchObject({ kind: "failed", reason: "unrecorded" });
  expect(explanationOf(answer)).toContain("launch records");
  await boundary.expectNoAdmission();
});

test("unreadable story records leave an ad hoc start available", async () => {
  const boundary = await admission((machine) =>
    machine.withRecordDocument({ text: badRecords }),
  );

  expect(
    await boundary.accept(makeMe.aLaunchRequest.adHoc().please()),
  ).toHaveProperty("kind", "accepted");
  expect(boundary.run).toHaveBeenCalledOnce();
  expect(await boundary.machine.readableRecordsByProject()).toBeUndefined();
});
