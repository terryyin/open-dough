import { expect, test } from "vitest";
import { launchDialog } from "../launches/ad-hoc-launch-page.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { boardWork } from "./board-work.ts";
import {
  banner,
  dashboardActions,
  recentStories,
} from "./dashboard-header-reading.ts";
import { popover } from "./recent-stories-frame.ts";

test("Recent stories is the first Dashboard action and has no control in the banner", async () => {
  await mountBoardFrame(boardWork([]), { width: 1280, height: 800 });
  await expect
    .element(dashboardActions.getByRole("button").first())
    .toHaveAccessibleName(/^Recent stories,/);
  await expect
    .element(banner.getByRole("button", { name: /^Recent stories,/ }))
    .not.toBeInTheDocument();
});

test("an outside Start session press closes Recent stories and focuses the launch instruction", async () => {
  await mountBoardFrame(boardWork([]), { width: 1280, height: 800 });
  await recentStories.click();
  await expect.element(popover).toBeVisible();

  await dashboardActions
    .getByRole("button", {
      name: "Start session in Open Dough",
      exact: true,
    })
    .click();

  await expect.element(popover).not.toBeInTheDocument();
  const launch = launchDialog("Start a session in Open Dough in Claude Code");
  await expect.element(launch.dialog).toBeVisible();
  await expect.element(launch.instruction).toHaveFocus();
});
