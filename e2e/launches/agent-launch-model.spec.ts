// A model chosen in a launch dialog reaches Claude and the saved launch
// request on an installed project, for that launch alone.
import { nextAcceptedAttemptId } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { openInstalledStoryBoard } from "../../dashboard/test-support/installedStoryCardPage.ts";
import { openProjectLaunch } from "../../dashboard/test-support/startSessionPage.ts";
import { claudeRefinementRepository } from "../../dashboard/test-support/support/claudeRefinementRepository.ts";
import { readClaudeLaunch } from "./claudeLaunchObservation.ts";
import { test } from "../../dashboard/test-support/support/startOriginTest.ts";

test.use({
  projectFolders: ["open-dough"],
  originRepository: claudeRefinementRepository(),
});

test("Opus launched from a dialog, the same dialog opens again on Default", async ({
  page,
  dashboard,
  origin,
}) => {
  dashboard.claudeScenario("launched");
  await openInstalledStoryBoard(page, origin);
  const first = await openProjectLaunch(page, "Open Dough");
  await first.chooseModel("opus");
  const before = dashboard.claudeLaunches().length;
  const acceptance = nextAcceptedAttemptId(page);
  await first.start();
  const outcome = await settledOutcome(dashboard, await acceptance);
  const selected = readClaudeLaunch(dashboard, outcome, before);
  await first.expectHidden();

  const second = await openProjectLaunch(page, "Open Dough");
  await expect(second.model).toHaveValue("");
  const defaultBefore = dashboard.claudeLaunches().length;
  const defaultAcceptance = nextAcceptedAttemptId(page);
  await second.start();
  const defaultOutcome = await settledOutcome(
    dashboard,
    await defaultAcceptance,
  );
  const defaulted = readClaudeLaunch(dashboard, defaultOutcome, defaultBefore);
  expect(dashboard.claudeLaunchCalls()).toHaveLength(2);
  expect(selected.started.model).toBe("opus");
  expect(selected.record.request.model).toBe("opus");
  expect(defaulted.started).not.toHaveProperty("model");
  expect(defaulted.record.request).not.toHaveProperty("model");
});
