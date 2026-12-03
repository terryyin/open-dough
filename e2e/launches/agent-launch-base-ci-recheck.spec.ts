// After a confirmed base-CI failure, a later pass skips the question; a new
// failure at another revision asks again.

import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { publishLaterHead } from "../../dashboard/test-support/support/publishLaterHead.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

test("confirmed failure then pass starts without asking again", async ({
  page,
  dashboard,
  origin,
}) => {
  const { ancestor, published } = await publishLaterHead(
    origin,
    page,
    "planning for recheck",
  );
  let runs = actionsForRuns([
    makeMe.aCiRun
      .with({
        headSha: ancestor,
        conclusion: "failure",
        url: "https://ci.invalid/x",
      })
      .please(),
  ]);
  published.serveActions((argv) => runs(argv));
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  await launch.start();
  const warning = launch.baseCiWarning("failed");
  await expect(warning.heading).toBeFocused();

  runs = actionsForRuns([
    makeMe.aCiRun
      .with({
        headSha: ancestor,
        conclusion: "success",
        url: "https://ci.invalid/fixed",
      })
      .please(),
  ]);
  dashboard.claudeScenario("launched");
  await warning.proceed.click();
  await launch.expectHidden();
  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
});

test("confirmed failure then a new failure at another revision asks again", async ({
  page,
  dashboard,
  origin,
}) => {
  const first = await publishLaterHead(origin, page, "first planning head");
  let runs = actionsForRuns([
    makeMe.aCiRun
      .with({
        headSha: first.ancestor,
        conclusion: "failure",
        url: "https://ci.invalid/x",
      })
      .please(),
  ]);
  first.published.serveActions((argv) => runs(argv));
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  await launch.start();
  const warning = launch.baseCiWarning("failed");
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText(first.ancestor.slice(0, 7));

  runs = actionsForRuns([
    makeMe.aCiRun
      .with({
        headSha: first.head,
        conclusion: "failure",
        url: "https://ci.invalid/y",
      })
      .please(),
  ]);
  await warning.proceed.click();
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText(first.head.slice(0, 7));
  await expect(launch.dialog).toContainText(
    "The base's CI changed after it was shown; review it again.",
  );
  await expect(launch.dialog).toContainText("https://ci.invalid/y");
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
});
