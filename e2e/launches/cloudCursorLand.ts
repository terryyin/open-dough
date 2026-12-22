// A provider branch on the fixture origin, and the dashboard restart that
// observes a finished Grok Build refinement.
import { writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import {
  cursorCloudLandLooks,
  cursorCloudLands,
} from "../../dashboard/server/hosts/cursor/cloudLand.ts";
import { nextAcceptedAttempt } from "../../dashboard/test-support/acceptedAttemptPage.ts";
import { settledOutcome } from "../../dashboard/test-support/acceptedAttempts.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { badgeLabels } from "../../dashboard/test-support/storyCardFacts.ts";
import {
  inspectedDetail,
  pressStoryStart,
  selectStory,
  slicePlanLink,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
  type DashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import { expect } from "../../dashboard/test-support/support/preparationPage.ts";
import type { StartOrigin } from "../../dashboard/test-support/support/startOrigin.ts";
import { git, type CursorCloud } from "./cloudCursor.ts";

export function publishProviderBranch(project: string, branch: string): string {
  const workspace = path.join(project, ".worktrees", "provider-tip");
  git(project, "fetch", "--quiet", "origin", "main");
  git(
    project,
    "worktree",
    "add",
    "--quiet",
    "-b",
    branch,
    workspace,
    "origin/main",
  );
  writeFileSync(path.join(workspace, "landed.txt"), "landed\n");
  git(workspace, "add", "landed.txt");
  git(workspace, "commit", "-q", "-m", "finish the refinement");
  git(workspace, "push", "--quiet", "origin", `HEAD:refs/heads/${branch}`);
  const tip = git(workspace, "rev-parse", "HEAD");
  git(project, "worktree", "remove", "--force", workspace);
  return tip;
}

export async function startCursorRefinement(
  page: Page,
  dashboard: DashboardServer,
) {
  const card = storyCard(parts(page).backlog, "Story A");
  const dialog = await (
    await pressStoryStart(card, "refinement")
  ).chooseCloud("cursor");
  const accepting = nextAcceptedAttempt(page);
  await dialog.start();
  const accepted = await accepting;
  return { card, outcome: await settledOutcome(dashboard, accepted.id) };
}

export function restartCursorDashboard(
  dashboard: DashboardServer,
  origin: Pick<StartOrigin, "machine">,
  cursorCloud: Pick<CursorCloud, "origin">,
) {
  return startDashboardServer({
    mode: "preview",
    prebuilt: sharedDashboardBuild,
    machine: origin.machine,
    github: dashboard.github,
    projectFolders: ["open-dough"],
    port: Number(new URL(dashboard.baseURL).port),
    extraEnv: { DOUGH_CURSOR_CLOUD_API: cursorCloud.origin },
  });
}

export async function expectNoTerminalStopOrMerge(page: Page) {
  const absent = (
    role: "button" | "link",
    name: string | RegExp,
    exact = false,
  ) => page.getByRole(role, exact ? { name, exact: true } : { name });
  await expect(absent("button", "Open terminal")).toHaveCount(0);
  await expect(absent("button", "Stop", true)).toHaveCount(0);
  await expect(absent("link", /pull request|merge/i)).toHaveCount(0);
  await expect(absent("button", /pull request|merge/i)).toHaveCount(0);
}

export async function finishedRefinementLand(
  page: Page,
  dashboard: DashboardServer,
  origin: StartOrigin,
  cursorCloud: CursorCloud,
  branch: string,
) {
  const trunk = async () =>
    (await origin.originGit("rev-parse", "main")).trim();
  await startCursorRefinement(page, dashboard);
  const whileRunning = await trunk();
  await page.goto("about:blank");
  await dashboard.close();
  cursorCloud.finishAfter(branch);
  const whileDown = await trunk();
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
          publishedTip: expect.any(String),
          branch,
          targetRef: "refs/heads/main",
        }),
      ]);
    const lands = cursorCloudLands(dashboard.home);
    await page.reload();
    const card = storyCard(parts(page).backlog, "Story A");
    await selectStory(card);
    const detail = await inspectedDetail(card);
    const planHref = await slicePlanLink(detail).getAttribute("href");
    const preparing = await credit(card).preparing.count();
    const badges = await badgeLabels(card);
    const looked = cursorCloudLandLooks(dashboard.home);
    await page.reload();
    await expect
      .poll(() => cursorCloudLandLooks(dashboard.home))
      .toBeGreaterThan(looked);
    return {
      whileRunning,
      whileDown,
      publishedTip: lands[0]?.publishedTip ?? "",
      targetRef: lands[0]?.targetRef ?? "",
      lands,
      landsAfterAnotherLook: cursorCloudLands(dashboard.home),
      acceptedSha: lands[0]?.acceptedSha ?? "",
      planHref,
      preparing,
      badges,
      mergedPullRequest: cursorCloud
        .requests()
        .some((request) => /pull|merge/i.test(request.path)),
    };
  } finally {
    await restarted.close();
  }
}
