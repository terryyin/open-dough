import { storyA } from "../../Distribution/tests/support/queued-repository.mjs";
import type { Page } from "@playwright/test";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { showColumn } from "../../dashboard/test-support/boardPage.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  pressStoryStart,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { repositoryDeciding } from "../../dashboard/test-support/support/queuedStories.ts";
import {
  expect,
  test as preparation,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { saveKey, startCursorCloud, type CursorCloud } from "./cloudCursor.ts";
import {
  providerDone,
  providerTakes,
  publishProviderTake,
} from "./cloudCursorExecution.ts";
import {
  cursorCloudLands,
  cursorCloudLandLooks,
} from "../../dashboard/server/hosts/cursor/cloudLand.ts";
import {
  expectNoTerminalStopOrMerge,
  restartCursorDashboard,
} from "./cloudCursorLand.ts";

const test = preparation.extend<{ cursorCloud: CursorCloud }>({
  // eslint-disable-next-line no-empty-pattern
  cursorCloud: async ({}, use) => {
    const cloud = await startCursorCloud();
    await use(cloud);
    await cloud.close();
  },
  extraEnv: async ({ cursorCloud }, use) => {
    await use({ DOUGH_CURSOR_CLOUD_API: cursorCloud.origin });
  },
});

test.use({ preparationHost: "codex" });

const cards = (page: Page) => ({
  backlog: storyCard(parts(page).backlog, storyA.title),
  taken: storyCard(parts(page).taken, storyA.title),
  done: storyCard(parts(page).recentlyDone, storyA.title),
});

test.beforeEach(async ({ page, origin, dashboard }) => {
  await publishCommittedOrigin(page, {
    repoDir: origin.origin,
    revision: origin.revision("base"),
    repository: "terryyin/open-dough",
    follows: true,
  });
  saveKey(dashboard.home);
  await page.goto("/");
});

test.describe("story branch", () => {
  test.use({
    originRepository: repositoryDeciding("This plan uses Story Branch Mode."),
  });

  test("a finished story-branch execution integrates, then the closure publishes", async ({
    cursorCloud,
    dashboard,
    origin,
    page,
  }) => {
    const branch = "cursor/finished-execution";
    const dialog = await (
      await pressStoryStart(cards(page).backlog, "execution")
    ).chooseCloud("cursor");
    await expect(
      dialog.dialog.getByRole("checkbox", { name: "Run in Grok Build cloud" }),
    ).toBeChecked();
    await expect(dialog.dialog).toContainText("one Take");
    await expect(dialog.dialog).toContainText("closure wrap-up");
    await expect(dialog.dialog).toContainText("No pull request");
    const accepting = nextAcceptedAttempt(page);
    await dialog.start();
    const accepted = await accepting;
    expect(await settledOutcome(dashboard, accepted.id)).toMatchObject({
      kind: "launched",
    });
    const take = await publishProviderTake(origin.project, branch);
    expect(providerTakes(origin.project, branch)).toHaveLength(1);
    expect(providerDone(origin.project, branch)).toHaveLength(0);
    const beforeClosure = (await origin.originGit("rev-parse", "main")).trim();
    expect(beforeClosure).toBe(origin.revision("base"));
    await expect(cards(page).done).toHaveCount(0);
    await expect(cards(page).taken).toHaveCount(0);
    await page.goto("about:blank");
    await dashboard.close();
    cursorCloud.finishAfter(branch);
    const restarted = await restartCursorDashboard(
      dashboard,
      origin,
      cursorCloud,
    );
    try {
      await page.goto("/");
      await expect
        .poll(() => cursorCloudLands(dashboard.home))
        .toEqual([
          expect.objectContaining({
            publishedTip: take,
            branch,
            targetRef: "refs/heads/main",
            closure: expect.objectContaining({
              coverage: "unavailable",
              success: false,
            }),
          }),
        ]);
      const closure =
        cursorCloudLands(dashboard.home)[0]?.closure?.publishedSha ?? "";
      const trunk = (await origin.originGit("rev-parse", "main")).trim();
      await origin.originGit("merge-base", "--is-ancestor", take, trunk);
      await origin.originGit("merge-base", "--is-ancestor", closure, trunk);
      expect(trunk).not.toBe(beforeClosure);
      await page.reload();
      await expect(cards(page).taken).toHaveCount(0);
      await showColumn(page, "Recently done");
      await expect(cards(page).done).toBeVisible();
      const posted = cursorCloud
        .requests()
        .find((request) => request.method === "POST");
      const id = (posted?.body as { agentId: string }).agentId;
      await expect(
        cards(page).done.getByRole("link", { name: "Open cloud agent" }),
      ).toHaveAttribute("href", `https://cursor.com/agents/${id}`);
      await expectNoTerminalStopOrMerge(page);
      expect(
        cursorCloud
          .requests()
          .some((request) => /pull|merge/i.test(request.path)),
      ).toBe(false);
      const looked = cursorCloudLandLooks(dashboard.home);
      await page.reload();
      await expect
        .poll(() => cursorCloudLandLooks(dashboard.home))
        .toBeGreaterThan(looked);
      expect(cursorCloudLands(dashboard.home)).toHaveLength(1);
    } finally {
      await restarted.close();
    }
  });
});

test.describe("trunk", () => {
  test.use({
    originRepository: repositoryDeciding("This plan uses Trunk Mode."),
  });

  test("a Ready Trunk Mode story offers no Grok Build cloud execution", async ({
    page,
  }) => {
    const card = cards(page).backlog;
    await expect(
      card.getByText("Ready for execution", { exact: true }),
    ).toBeVisible();
    const dialog = await (
      await pressStoryStart(card, "execution")
    ).chooseHost("cursor");
    await expect(
      dialog.dialog.getByRole("checkbox", { name: "Run in Grok Build cloud" }),
    ).toHaveCount(0);
  });
});
