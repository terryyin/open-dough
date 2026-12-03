// Installed execution starts judge published target CI before native launch.
// GitHub Actions supplies the result; the dialog confirms failed revisions,
// while a pass or an already kept start proceeds without another question.

import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import { publishLaterHead } from "../../dashboard/test-support/support/publishLaterHead.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  reachKeptStart,
  pressKeptStart,
} from "../../dashboard/test-support/keptStartJourney.ts";
import { originMain } from "../../dashboard/test-support/support/originBacklog.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { expectServedHomesReach } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

test("a passing nearest result starts with no question when the head has none", async ({
  page,
  dashboard,
  origin,
}) => {
  const { ancestor, head, published } = await publishLaterHead(
    origin,
    page,
    "planning-only head",
  );
  published.serveActions(
    actionsForRuns([
      makeMe.aCiRun.with({ headSha: ancestor, conclusion: "success" }).please(),
    ]),
  );
  expectServedHomesReach(dashboard.github, published.repository, head);
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  dashboard.claudeScenario("launched");
  await launch.start();
  await launch.expectHidden();
  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
  expect(head).not.toBe(ancestor);
  expect(await origin.takenProfiles()).toHaveLength(1);
  expectServedHomesReach(
    dashboard.github,
    published.repository,
    await originMain(origin),
  );
});

test("a failed base asks; Back starts nothing; Continue starts", async ({
  page,
  dashboard,
  origin,
}) => {
  const before = await originMain(origin);
  const { ancestor, head, published } = await publishLaterHead(
    origin,
    page,
    "planning after failure",
  );
  const runUrl = "https://ci.invalid/failed-base";
  published.serveActions(
    actionsForRuns([
      makeMe.aCiRun
        .with({ headSha: ancestor, conclusion: "failure", url: runUrl })
        .please(),
    ]),
  );
  expectServedHomesReach(dashboard.github, published.repository, head);
  await openUntilRead(page);
  const card = parts(page).backlog.getByRole("article", { name: "Story A" });
  const launch = await pressStoryStart(card, "execution");
  await launch.fillDraft("Fix the base.");
  await launch.start();

  const warning = launch.baseCiWarning("failed");
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText("main");
  await expect(launch.dialog).toContainText(ancestor.slice(0, 7));
  await expect(launch.dialog).toContainText(
    "One later commit has no result of its own.",
  );
  await expect(launch.dialog).toContainText(runUrl);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await originMain(origin)).toBe(head);
  expect(await origin.takenProfiles()).toEqual([]);

  await warning.back.click();
  await expect(launch.startButton).toBeFocused();
  await expect(launch.draft).toHaveValue("Fix the base.");
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  expect(await origin.takenProfiles()).toEqual([]);
  expect(await originMain(origin)).toBe(head);

  dashboard.claudeScenario("launched");
  await launch.start();
  await expect(warning.heading).toBeFocused();
  await warning.proceed.click();
  await launch.expectHidden();
  await expect
    .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
    .toHaveLength(1);
  expect(await origin.takenProfiles()).toHaveLength(1);
  expect(before).not.toBe(head);
  expectServedHomesReach(
    dashboard.github,
    published.repository,
    await originMain(origin),
  );
});

test("a kept start resumed is not asked even with a failing base", async ({
  page,
  dashboard,
  origin,
}) => {
  const { takenStoryCard } = await reachKeptStart(page, dashboard, origin);
  const published = await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: (await origin.originGit("rev-parse", "main")).trim(),
    repository: "terryyin/open-dough",
    follows: true,
  });
  published.serveActions(
    actionsForRuns([
      makeMe.aCiRun
        .with({
          headSha: (await origin.originGit("rev-parse", "main")).trim(),
          conclusion: "failure",
          url: "https://ci.invalid/kept-fail",
        })
        .please(),
    ]),
  );
  dashboard.claudeScenario("launched");
  const launch = await pressKeptStart(takenStoryCard);
  await expect(launch.dialog).toContainText(
    "This story's Take is already published on origin, so Start publishes no second Take.",
  );
  await launch.start();
  await launch.expectHidden();
  await expect
    .poll(() => dashboard.claudeLaunchCalls().length, {
      timeout: launchWaitMs,
    })
    .toBeGreaterThanOrEqual(2);
});
