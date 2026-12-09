import { renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, expect, onTestFinished, test } from "vitest";
import { queuedReadyRepository } from "../../../Distribution/tests/support/queued-repository.mjs";
import { boardConfirmation } from "../../server/boardConfirmation.ts";
import {
  agentLaunchEndpoint,
  launchRecordsSchema,
} from "../../src/agentLaunch.ts";
import { feedbackWatchListPath } from "../../src/feedbackReview.ts";
import { maintenanceOffReason } from "../../src/feedbackMaintenanceState.ts";
import { publishCommittedOrigin } from "../../test-support/committedOrigin.ts";
import { startDashboardServer } from "../../test-support/support/dashboardServer.ts";
import {
  authorizeFeedbackMaintenance,
  dayFromToday,
  dueWatchList,
  withdrawFeedbackMaintenance,
} from "../../test-support/support/feedbackMaintenanceDue.ts";
import { admittedStory } from "../../test-support/support/isolatedSessionAdmissionProof.ts";
import { launchWaitMs } from "../../test-support/support/launchWait.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { homeReviewRepository } from "../../test-support/support/reviewRepositoryFixture.ts";
import { startOrigin } from "../../test-support/support/startOrigin.ts";

async function startScheduledMaintenance() {
  const origin = await startOrigin(queuedReadyRepository().please(), {
    host: "codex",
  });
  onTestFinished(() => {
    origin.cleanup();
  });
  const dashboard = await startDashboardServer({
    mode: "boundary",
    machine: origin.machine,
    projectFolders: ["open-dough"],
    maintenanceCheckMs: 100,
    launchTimeoutMs: launchWaitMs,
    codex: true,
  });
  onTestFinished(() => dashboard.close());
  const due = dayFromToday(-1);
  const revision = await origin.publishRevision({
    message: "Schedule feedback maintenance",
    files: { [feedbackWatchListPath]: dueWatchList(due, dayFromToday(-7)) },
  });
  await publishCommittedOrigin(dashboard.github, {
    repoDir: origin.origin,
    revision,
    repository: "terryyin/open-dough",
    follows: true,
  });
  return { dashboard, origin, due, revision };
}

let fixture: Awaited<ReturnType<typeof startScheduledMaintenance>>;

beforeEach(async () => {
  fixture = await startScheduledMaintenance();
});

async function sessions() {
  const { dashboard } = fixture;
  const response = await rawRequest({
    url: `${dashboard.baseURL}${agentLaunchEndpoint}`,
    headers: { Origin: dashboard.origin },
  });
  expect(response.status).toBe(200);
  return launchRecordsSchema.parse(JSON.parse(response.body));
}

test(
  "due feedback maintenance starts with its due date and Taken story identity",
  { timeout: launchWaitMs },
  async () => {
    const { dashboard, origin, due } = fixture;
    authorizeFeedbackMaintenance(dashboard.home, { host: "codex" });

    await expect
      .poll(
        () =>
          dashboard.codex.calls.filter(({ method }) => method === "turn/start"),
        { timeout: launchWaitMs },
      )
      .toHaveLength(1);
    const story = await admittedStory(origin, "Feedback maintenance");
    await expect
      .poll(async () => (await sessions()).records[0]?.request)
      .toMatchObject({
        workflow: "ad-hoc",
        maintenance: { due },
        storyIdentity: story.identity,
      });
  },
);

test("a warm Dashboard with a due watch list admits nothing after its origin disappears", async () => {
  const { dashboard, origin, due, revision } = fixture;
  const leftover = path.join(origin.project, "notes.txt");
  writeFileSync(leftover, "unfinished\n");
  authorizeFeedbackMaintenance(dashboard.home, { host: "codex" });
  // The leftover holds the launch, and the row and last launch say why.
  const reason = "execution checkout has existing changes (1 changed path)";
  await expect
    .poll(async () => (await sessions()).feedbackMaintenance)
    .toMatchObject({
      nextDue: { date: due, reached: true },
      row: { kind: "not-started", due, reason },
      lastLaunch: { kind: "held", due, reason },
    });

  const review = homeReviewRepository(dashboard.home);
  const before = await boardConfirmation(review, "main");
  expect(before).toMatchObject({ revision });
  // Off settles any check already past its watch-list read before the origin
  // and the leftover go, so only checks reading after both can admit.
  withdrawFeedbackMaintenance(dashboard.home);
  await expect
    .poll(async () => (await sessions()).feedbackMaintenance)
    .toMatchObject({
      row: { kind: "not-started", due, reason: maintenanceOffReason },
      lastLaunch: { kind: "none" },
    });
  const lost = `${origin.origin}-disconnected`;
  renameSync(origin.origin, lost);
  onTestFinished(() => {
    renameSync(lost, origin.origin);
  });
  rmSync(leftover);
  authorizeFeedbackMaintenance(dashboard.home, { host: "codex" });

  await expect
    .poll(async () => (await sessions()).feedbackMaintenance)
    .toEqual({ source: "open-dough", lastLaunch: { kind: "none" } });
  expect(await boardConfirmation(review, "main")).toMatchObject({ revision });
  expect(
    dashboard.codex.calls.filter(({ method }) => method === "turn/start"),
  ).toEqual([]);
  expect((await sessions()).records).toEqual([]);
  expect(
    dashboard.github.calls.filter(
      ({ request }) =>
        request.kind === "ref" ||
        (request.kind === "content" && request.path === feedbackWatchListPath),
    ),
  ).toEqual([]);
});
