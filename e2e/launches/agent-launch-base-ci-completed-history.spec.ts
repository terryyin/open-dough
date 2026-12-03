// Running base CI retains its warning beside completed strict-ancestor
// evidence, or a truthful gap, before a developer confirms the start.

import { keptStarts } from "../../dashboard/test-support/agentLaunchBoundary.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { launchWaitMs } from "../../dashboard/test-support/support/launchWait.ts";
import {
  originCommit,
  publishLaterHead,
} from "../../dashboard/test-support/support/publishLaterHead.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { actionsForRuns } from "../../dashboard/test-support/support/baseCiActions.ts";
import { pressStoryStart } from "../../dashboard/test-support/storyCardControls.ts";

for (const conclusion of ["success", "failure"] as const) {
  test(`an in-progress nearest result shows its nearest completed ${conclusion} and starts nothing until Continue`, async ({
    page,
    dashboard,
    origin,
  }) => {
    const completed = await publishLaterHead(
      origin,
      page,
      "last completed base",
    );
    // A merged sibling is reachable from the target but not an ancestor of the
    // running revision. Its more recent completed result must not be selected.
    // It is committed before the running revision so the date-ordered target
    // listing keeps the running revision first whatever second each lands in.
    const sibling = await originCommit(origin, "sibling completed base", [
      completed.head,
    ]);
    const running = await publishLaterHead(origin, page, "running base");
    const merge = await originCommit(origin, "planning while CI runs", [
      running.head,
      sibling,
    ]);
    await origin.originGit("update-ref", "refs/heads/main", merge);
    const ancestor = running.head;
    const published = running.published;
    const runUrl = "https://ci.invalid/running-base";
    published.serveActions(
      actionsForRuns([
        makeMe.aCiRun
          .with({ headSha: ancestor, status: "in_progress", url: runUrl })
          .please(),
        makeMe.aCiRun
          .with({
            headSha: completed.head,
            conclusion: "failure",
            url: "https://ci.invalid/older-attempt",
          })
          .please(),
        makeMe.aCiRun
          .with({
            headSha: completed.head,
            conclusion,
            url: "https://ci.invalid/completed-base",
          })
          .please(),
        makeMe.aCiRun
          .with({
            headSha: completed.head,
            status: "queued",
            url: "https://ci.invalid/pending-rerun",
          })
          .please(),
        makeMe.aCiRun
          .with({
            headSha: completed.ancestor,
            conclusion: "success",
            url: "https://ci.invalid/older-pass",
          })
          .please(),
        makeMe.aCiRun
          .with({
            headSha: sibling,
            conclusion: "failure",
            url: "https://ci.invalid/unrelated",
          })
          .please(),
      ]),
    );
    await openUntilRead(page);
    const card = parts(page).backlog.getByRole("article", { name: "Story A" });
    const launch = await pressStoryStart(card, "execution");
    await launch.start();

    const warning = launch.baseCiWarning("running");
    await expect(warning.heading).toBeFocused();
    await expect(launch.dialog).toContainText("main");
    await expect(launch.dialog).toContainText(ancestor.slice(0, 7));
    await expect(launch.dialog).toContainText(
      "has a nearest CI check that is still running.",
    );
    await expect(launch.dialog).toContainText(
      "One later commit has no result of its own.",
    );
    await expect(launch.dialog).toContainText(runUrl);
    await expect(launch.dialog).toContainText(
      `Nearest completed ancestor: ${completed.head.slice(0, 7)} (last completed base) — ${conclusion === "success" ? "passed" : "failed"}.`,
    );
    await expect(
      launch.dialog.getByRole("link", {
        name: "https://ci.invalid/completed-base",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      launch.dialog.getByRole("link", {
        name: "https://ci.invalid/older-pass",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      launch.dialog.getByRole("link", {
        name: "https://ci.invalid/older-attempt",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      launch.dialog.getByRole("link", {
        name: "https://ci.invalid/pending-rerun",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      launch.dialog.getByRole("link", {
        name: "https://ci.invalid/unrelated",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(warning.proceed).toBeVisible();
    await expect(launch.baseCiWarning("failed").heading).toHaveCount(0);
    await expect(launch.baseCiWarning("unread").heading).toHaveCount(0);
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
}

test("a running base with no completed ancestor reports the readable-history gap", async ({
  page,
  dashboard,
  origin,
}) => {
  const { ancestor, published } = await publishLaterHead(
    origin,
    page,
    "unchecked head",
  );
  published.serveActions(
    actionsForRuns([
      makeMe.aCiRun
        .with({
          headSha: ancestor,
          status: "in_progress",
          url: "https://ci.invalid/running-only",
        })
        .please(),
      makeMe.aCiRun
        .with({
          headSha: "ff".repeat(20),
          conclusion: "success",
          url: "https://ci.invalid/unrelated-pass",
        })
        .please(),
    ]),
  );
  await openUntilRead(page);
  const launch = await pressStoryStart(
    parts(page).backlog.getByRole("article", { name: "Story A" }),
    "execution",
  );
  await launch.start();
  const warning = launch.baseCiWarning("running");
  await expect(warning.heading).toBeFocused();
  await expect(launch.dialog).toContainText(
    "No completed ancestor result of the selected check was found in the readable history.",
  );
  await expect(
    launch.dialog.getByRole("link", {
      name: "https://ci.invalid/unrelated-pass",
      exact: true,
    }),
  ).toHaveCount(0);
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
  await warning.back.click();
  await expect(launch.startButton).toBeFocused();
});
