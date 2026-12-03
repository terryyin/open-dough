// Unreadable base-CI judgments ask before a new execution start: rate-limited
// or empty Actions answers ask without a CI result and start nothing unconfirmed.

import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  actionsForRuns,
  actionsWorkflowAnswer,
} from "../../dashboard/test-support/support/baseCiActions.ts";
import { publishLaterHead } from "../../dashboard/test-support/support/publishLaterHead.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { rateLimitedAnswer } from "../../dashboard/test-support/originAnswers.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

test("a rate-limited Actions answer asks without CI result and never shows a pass", async ({
  page,
  dashboard,
  origin,
}) => {
  const { published } = await publishLaterHead(
    origin,
    page,
    "planning under rate limit",
  );
  published.serveActions((argv) => {
    const route = argv.find((argument) => argument.startsWith("repos/")) ?? "";
    if (/\/actions\/workflows\/[^/?]+$/.test(route)) {
      return actionsWorkflowAnswer();
    }
    if (/\/actions\/workflows\/[^/]+\/runs(?:\?|$)/.test(route)) {
      return rateLimitedAnswer(403, { "Retry-After": "1" });
    }
    return undefined;
  });
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  await launch.start();

  const warning = launch.baseCiWarning("unread");
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText("main");
  await expect(launch.dialog).toContainText("could not have its CI read.");
  await expect(launch.dialog).toContainText(
    "GitHub directed a wait of 1 s before the next request",
  );
  await expect(warning.proceed).toBeVisible();
  await expect(launch.baseCiWarning("failed").heading).toHaveCount(0);
  await expect(launch.baseCiWarning("running").heading).toHaveCount(0);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);

  await warning.back.click();
  await expect(launch.startButton).toBeFocused();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);
});

test("an empty Actions listing asks without CI result for no readable check", async ({
  page,
  dashboard,
  origin,
}) => {
  const { published } = await publishLaterHead(
    origin,
    page,
    "planning with no CI result",
  );
  published.serveActions(actionsForRuns([]));
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  await launch.start();

  const warning = launch.baseCiWarning("unread");
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText("main");
  await expect(launch.dialog).toContainText("could not have its CI read.");
  await expect(launch.dialog).toContainText(
    "No result of the selected check was found in the readable history",
  );
  await expect(warning.proceed).toBeVisible();
  await expect(launch.baseCiWarning("failed").heading).toHaveCount(0);
  await expect(launch.baseCiWarning("running").heading).toHaveCount(0);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);

  dashboard.claudeScenario("launched");
  await warning.proceed.click();
  await launch.expectHidden();
  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
  expect(await origin.takenProfiles()).toHaveLength(1);
});
