// A completed report naming the next queued ready story starts it
// (../../dashboard/server/automaticStart.ts) with the reporting launch's
// model and effort, and the Board shows it Taken. Real start, launch, trunk
// integration and reporting command over a real bare origin with the
// synthetic `claude`; the dashboard serves a passing trunk build. The
// evaluation's decisions are
// ../../dashboard/backend-tests/launches/automatic-start.spec.ts. The
// reporting script is this run's, which names a next story before a release
// installs it.

import { storyB } from "../../Distribution/tests/support/queued-repository.mjs";
import type { LaunchRecord } from "../../dashboard/src/launchRecord.ts";
import { recordsOf } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { reportedNamingNext } from "../../dashboard/test-support/support/automaticStartReport.ts";
import type { DashboardServer } from "../../dashboard/test-support/support/dashboardServer.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { claimedLaunchWithStoryCommit } from "../../dashboard/test-support/support/storyBranchIntegration.ts";

const choices = { model: "opus", effort: "high" };

// The kept launch record's request for the next story, once its session is kept.
async function nextStoryRequest(dashboard: DashboardServer) {
  const records = (await recordsOf(dashboard, "open-dough")) as LaunchRecord[];
  return records.find(({ request }) => request.title === storyB.title)?.request;
}

test("a landed execution reporting completed with its next queued ready story starts it with the same model and effort, Taken on the Board", async ({
  page,
  dashboard,
  origin,
}) => {
  const { reporting } =
    await test.step("Given a Claude execution with a model and effort landed its story", async () => {
      const launched = await claimedLaunchWithStoryCommit(
        origin,
        dashboard,
        false,
        { choices },
      );
      await launched.integrated();
      return launched;
    });
  await test.step("When it reports completed naming the next queued ready story", async () => {
    dashboard.claudeScenario("launched");
    const reported = await reportedNamingNext(
      reporting.command,
      origin.machine,
      storyB.identity,
    );
    expect(reported.ok, reported.stderr).toBe(true);
  });
  await test.step("Then the next story's session launches with the same model and effort", async () => {
    await expect
      .poll(() => nextStoryRequest(dashboard), { timeout: launchWaitMs })
      .toMatchObject({ workflow: "execution", host: "claude", ...choices });
  });
  await test.step("And the Board shows it Taken", async () => {
    await openUntilRead(page);
    await expect(
      parts(page).taken.getByRole("article", { name: storyB.title }),
    ).toBeVisible();
  });
});
