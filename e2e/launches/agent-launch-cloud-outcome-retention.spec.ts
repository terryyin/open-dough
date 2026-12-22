import { randomUUID } from "node:crypto";
import { publishHostedOutcome } from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-publication.mjs";
import { hostedOutcomeBranch } from "../../Distribution/src/skills/dough-execute-plan/scripts/hosted-outcome-receipt.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  queuedRepositoryWithRoughStory,
  roughStoryC,
  storyA,
  storyB,
} from "../../Distribution/tests/support/queued-repository.mjs";
import { publishBranch } from "../../dashboard/test-support/committedOriginRepo.ts";
import {
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { fixtureServerMode } from "../../dashboard/test-support/dashboardTest.ts";
import { showRecentlyDoneCloudSessions } from "../../dashboard/test-support/recentlyDoneSessionsSidebarPage.ts";
import {
  isRevisionStream,
  streamServerEnv,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  expectFigure,
  sessionsSidebarFigures,
} from "../../dashboard/test-support/sessionsSidebarFigures.ts";
import {
  codexAttaches,
  codexLines,
} from "../../dashboard/test-support/support/codexTerminal.ts";
import { startDashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import { keepMoreLaunchRecordsBesideServer } from "../../dashboard/test-support/support/launchStore.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { terminalScreen } from "../../dashboard/test-support/terminalScreen.ts";
import { sessionsSidebarElapsedOf } from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { cloudSubmissions, prepareCloudProject } from "./cloudCodex.ts";

test.use({
  preparationHost: "codex",
  originRepository: queuedRepositoryWithRoughStory(roughStoryC).please(),
  preholdRevisionStreamSlots: false,
  extraEnv: { ...streamServerEnv, DOUGH_ALERT_CHECK_MS: "250" },
});

function savedCloudRun(minutesAgo: number) {
  const reference = randomUUID();
  return {
    reference,
    record: makeMe.aLaunchRecord
      .refining(roughStoryC)
      .inCodexSession({
        sessionId: randomUUID(),
        location: "cloud",
        hostedOutcomeReference: reference,
      })
      .launchedAt(new Date(Date.now() - minutesAgo * 60_000).toISOString())
      .withFirstInput({ state: "confirmed" })
      .please(),
  };
}

test("keeps exact hosted finishes across a Dashboard restart and opens the older saved conversation", async ({
  dashboard,
  page,
  origin,
  codexProtocol,
  serverMode,
}) => {
  const older = savedCloudRun(30);
  const newer = savedCloudRun(20);
  const unknown = savedCloudRun(10);
  await keepMoreLaunchRecordsBesideServer(dashboard, [
    older.record,
    newer.record,
    unknown.record,
  ]);
  const admittedStream = page.waitForResponse((response) =>
    isRevisionStream(response.url()),
  );
  const { native, published } = await prepareCloudProject({
    codexProtocol,
    page,
    origin,
  });
  expect((await admittedStream).ok()).toBe(true);
  const shown = await showRecentlyDoneCloudSessions(page);
  const { active } = sessionsSidebarFigures(page);
  const title = roughStoryC.title;
  await expectFigure(active, 3, "3 active sessions");
  await expect(shown.entries).toHaveCount(0);

  const succeededAt = new Date(Date.now() - 4 * 60_000).toISOString();
  const failedAt = new Date(Date.now() - 2 * 60_000).toISOString();
  const publish = (
    reference: string,
    outcome: "succeeded" | "failed",
    observedAt: string,
  ) =>
    publishHostedOutcome({
      workspace: origin.project,
      receipt: makeMe.aHostedOutcomeReceipt
        .with({
          version: 1,
          project: published.repository,
          story: roughStoryC.identity,
          workflow: "refinement",
          launch: reference,
          outcome,
          observedAt,
        })
        .please(),
    });

  await publish(older.reference, "succeeded", succeededAt);
  await expectFigure(active, 2, "2 active sessions");
  const success = shown.finishedCloudRun(title, "Succeeded");
  await expect(success.entry).toBeVisible();
  await expect(success.open).toHaveAccessibleDescription(
    /Codex Cloud · Open Dough · Refinement · Succeeded/,
  );
  await expect(sessionsSidebarElapsedOf(success.entry)).toHaveAttribute(
    "datetime",
    succeededAt,
  );

  await publish(newer.reference, "failed", failedAt);
  await expectFigure(active, 1, "1 active session");
  await expect(shown.openEntries).toHaveCount(1);
  await expect(shown.openEntries).not.toContainText(/Succeeded|Failed/);
  const failure = shown.finishedCloudRun(title, "Failed");
  await expect(failure.entry).toBeVisible();
  await expect(failure.open).toHaveAccessibleDescription(
    /Codex Cloud · Open Dough · Refinement · Failed/,
  );
  await expect(sessionsSidebarElapsedOf(failure.entry)).toHaveAttribute(
    "aria-label",
    /^Finished \d+m ago$/,
  );
  await expect(shown.entries.nth(0)).toContainText("Failed");
  await expect(shown.entries.nth(1)).toContainText("Succeeded");
  await expectMembership(page, {
    taken: [],
    backlog: [storyA.title, storyB.title, title],
  });

  await dashboard.close();
  publishBranch(origin.origin, hostedOutcomeBranch, undefined);
  const restarted = await startDashboardServer({
    ...fixtureServerMode(serverMode),
    github: dashboard.github,
    machine: origin.machine,
    projectFolders: ["open-dough"],
    port: Number(new URL(dashboard.baseURL).port),
    codexProtocol: native,
  });
  try {
    await page.goto("/");
    const retained = await showRecentlyDoneCloudSessions(page);
    await expectFigure(active, 1, "1 active session");
    await expect(
      retained.finishedCloudRun(title, "Failed").entry,
    ).toBeVisible();
    const original = retained.finishedCloudRun(title, "Succeeded");
    await original.open.click();
    await terminalScreen(page).expectText("original retained history");
    await expect(original.entry).toBeVisible();
    await expect(parts(page).backlog).toContainText(title);
    const attaches = codexAttaches(native);
    expect(attaches.map(({ args }) => args)).toEqual([
      ["resume", "--cloud", "--no-alt-screen", older.record.session.sessionId],
    ]);
    for (const { pid } of attaches) expect(codexLines(native, pid)).toEqual([]);
    expect(cloudSubmissions(restarted.home)).toEqual([]);
  } finally {
    await restarted.close();
  }
});
