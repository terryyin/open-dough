import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { launchDialog } from "../launches/ad-hoc-launch-page.ts";
import { tabTo } from "./board-accessibility.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { boardReading } from "./board-reading-page.ts";
import { portrait, tapWhereShown, useTouchScreen } from "./board-touch-page.ts";
import { boardWork, defaultTakenStory } from "./board-work.ts";
import {
  banner,
  dashboardActions,
  recentStories,
} from "./dashboard-header-reading.ts";
import { fitsViewport } from "./frame-icon-control.ts";
import { popover, wholeProject } from "./recent-stories-frame.ts";

const recentName = "Recent stories, no story selected";
const recentLabel = recentStories.getByText("Recent stories", { exact: true });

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

test("on a wide Board Recent stories shows its label under the crosshair", async () => {
  await mountBoardFrame(boardWork([]), { width: 1280, height: 800 });

  expect(recentLabel.query()?.checkVisibility()).toBe(true);
  const crosshair = recentStories
    .element()
    .querySelector("svg.lucide-crosshair");
  if (crosshair === null)
    throw new Error("Expected the Recent stories crosshair.");
  expect(crosshair.checkVisibility()).toBe(true);
  expect(
    recentLabel.element().getBoundingClientRect().top,
  ).toBeGreaterThanOrEqual(crosshair.getBoundingClientRect().bottom);
});

test("at phone width the Recent stories crosshair keeps its name and tooltip and opens the chooser by touch", async () => {
  await useTouchScreen();
  await mountBoardFrame(boardWork([]), portrait);

  await expect.element(recentStories).toHaveAccessibleName(recentName);
  expect(recentLabel.query()?.checkVisibility() ?? false).toBe(false);
  expect(
    recentStories
      .element()
      .querySelector("svg.lucide-crosshair")
      ?.checkVisibility(),
  ).toBe(true);

  const tooltip = dashboardActions.getByText(recentName, { exact: true });
  await tabTo(recentStories.element());
  await expect.element(tooltip).toBeVisible();
  expect(fitsViewport(tooltip.element())).toBe(true);

  await tapWhereShown(recentStories.element());
  await expect.element(popover).toBeVisible();
  await expect.element(wholeProject).toHaveAttribute("aria-current", "true");
});

test("Recent stories highlights the crosshair and names the story in its tooltip while a story is selected", async () => {
  await mountBoardFrame(boardWork([]), { width: 1280, height: 800 });

  await expect.element(recentStories).toHaveAccessibleName(recentName);
  const control = recentStories.element();
  const restingColor = getComputedStyle(control).color;

  await boardReading.selectStory(defaultTakenStory.title);
  const selectedName = `Recent stories, ${defaultTakenStory.identity} selected`;
  await expect.element(recentStories).toHaveAccessibleName(selectedName);
  expect(getComputedStyle(control).color).not.toBe(restingColor);
  await recentStories.hover();
  await expect
    .element(dashboardActions.getByText(selectedName, { exact: true }))
    .toBeVisible();
  await userEvent.unhover(recentStories);

  await boardReading.selectStory(defaultTakenStory.title, false);
  await expect.element(recentStories).toHaveAccessibleName(recentName);
  expect(getComputedStyle(control).color).toBe(restingColor);
});
