// After a confirmed base-CI failure, a later pass skips the question; a new
// failure at another revision asks again. A reused pass cannot start work
// while fresh published Git cannot be verified.

import { renameSync } from "node:fs";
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

const baseCiFailedHeading = "Base CI failed";
const baseCiUnreadHeading = "Base CI could not be read";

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
  await pressStoryStart(card, "execution");
  const dialog = page.getByRole("dialog", {
    name: "Start execution in Claude Code",
  });
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: baseCiFailedHeading }),
  ).toBeFocused();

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
  await dialog
    .getByRole("button", { name: "Continue on failing base" })
    .click();
  await expect(dialog).toBeHidden();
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
  await pressStoryStart(card, "execution");
  const dialog = page.getByRole("dialog", {
    name: "Start execution in Claude Code",
  });
  await dialog.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    dialog.getByRole("heading", { name: baseCiFailedHeading }),
  ).toBeFocused();
  await expect(dialog).toContainText(first.ancestor.slice(0, 7));

  runs = actionsForRuns([
    makeMe.aCiRun
      .with({
        headSha: first.head,
        conclusion: "failure",
        url: "https://ci.invalid/y",
      })
      .please(),
  ]);
  await dialog
    .getByRole("button", { name: "Continue on failing base" })
    .click();
  await expect(
    dialog.getByRole("heading", { name: baseCiFailedHeading }),
  ).toBeFocused();
  await expect(dialog).toContainText(first.head.slice(0, 7));
  await expect(dialog).toContainText(
    "The base's CI changed after it was shown; review it again.",
  );
  await expect(dialog).toContainText("https://ci.invalid/y");
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
  expect(await keptStarts(dashboard)).toEqual([]);
});

test.describe("with a reused origin check", () => {
  test.use({ revisionCheckReuseMs: 60_000 });

  test("a warm pass with origin unavailable asks unread, then the confirmation recheck judges fresh Git", async ({
    page,
    dashboard,
    origin,
  }) => {
    const { ancestor, published } = await publishLaterHead(
      origin,
      page,
      "planning before origin leaves",
    );
    published.serveActions(
      actionsForRuns([
        makeMe.aCiRun
          .with({
            headSha: ancestor,
            conclusion: "success",
            url: "https://ci.invalid/pass",
          })
          .please(),
      ]),
    );
    await openUntilRead(page);
    const away = `${origin.origin}-away`;
    renameSync(origin.origin, away);
    const card = parts(page).backlog.getByRole("article", { name: "Story A" });
    await pressStoryStart(card, "execution");
    const dialog = page.getByRole("dialog", {
      name: "Start execution in Claude Code",
    });
    await dialog.getByRole("button", { name: "Start", exact: true }).click();
    await expect(
      dialog.getByRole("heading", { name: baseCiUnreadHeading }),
    ).toBeFocused();
    await expect(dialog).toContainText(
      "The published head of main could not be verified",
    );
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
    expect(await keptStarts(dashboard)).toEqual([]);

    renameSync(away, origin.origin);
    expect(await origin.takenProfiles()).toEqual([]);
    dashboard.claudeScenario("launched");
    await dialog
      .getByRole("button", { name: "Continue without CI result" })
      .click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() => dashboard.claudeLaunchCalls(), { timeout: launchWaitMs })
      .toHaveLength(1);
  });
});
