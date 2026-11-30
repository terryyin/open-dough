import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { tabTo } from "../navigation/board-accessibility.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { boardReading } from "../navigation/board-reading-page.ts";
import { fitsViewport } from "../navigation/frame-icon-control.ts";
import { box } from "./launch-layout-page.ts";

const wide = { width: 1000, height: 700 };
const phone = { width: 390, height: 700 };
const startName = "Start session in Open Dough";
const actions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });
const start = () =>
  actions().getByRole("button", {
    name: startName,
    exact: true,
  });

test("the Board shows Start session with its text under the icon at the right end of the row beneath the banner", async () => {
  await mountBoardFrame(boardWork([]), wide);

  await expect.element(actions()).toBeVisible();
  const banner = box(page.getByRole("banner"));
  const row = box(actions());
  const control = box(start());
  expect(row.top).toBeCloseTo(banner.bottom, 0);
  expect(control.right).toBeCloseTo(row.right, 0);

  const label = start().getByText("Start session", { exact: true });
  await expect.element(label).toBeVisible();
  const icon = start().element().querySelector("svg");
  if (icon === null) throw new Error("Start session has no icon.");
  expect(box(label).top).toBeGreaterThanOrEqual(
    icon.getBoundingClientRect().bottom,
  );
});

test("at phone width Start session keeps its name and shows only its icon at the end of Dashboard actions", async () => {
  await mountBoardFrame(boardWork([]), phone);

  await expect.element(start()).toHaveAccessibleName(startName);
  await expect
    .element(start().getByText("Start session", { exact: true }))
    .not.toBeVisible();
  expect(start().element().querySelector("svg")?.checkVisibility()).toBe(true);
  expect(box(start()).right).toBeCloseTo(box(actions()).right, 0);
});

test("at phone width the Start session tooltip shows the project name on hover and keyboard focus", async () => {
  await mountBoardFrame(boardWork([]), phone);
  const tooltip = actions().getByText(startName, { exact: true });

  await expect.element(tooltip).not.toBeVisible();
  await start().hover();
  await expect.element(tooltip).toBeVisible();
  expect(fitsViewport(tooltip.element())).toBe(true);
  await userEvent.unhover(start());
  await expect.element(tooltip).not.toBeVisible();

  await tabTo(start().element());
  await expect.element(start()).toHaveFocus();
  await expect.element(tooltip).toBeVisible();
  expect(fitsViewport(tooltip.element())).toBe(true);
});

test("Start session shows its text once the page reaches the banner's 48rem breakpoint", async () => {
  await mountBoardFrame(boardWork([]), { width: 767, height: 700 });
  const label = start().getByText("Start session", { exact: true });

  await expect.element(label).not.toBeVisible();
  await page.viewport(768, 700);
  await expect.element(label).toBeVisible();
});

test("Start session opens the project dialog on the whole Board", async () => {
  await mountBoardFrame(boardWork([], { taken: [] }), wide);

  await start().click();

  await expect
    .element(
      page.getByRole("dialog", {
        name: "Start a session in Open Dough in Claude Code",
        exact: true,
      }),
    )
    .toBeVisible();
});

test("Start session opens the project dialog with a Taken story selected", async () => {
  const taken = story("Review the selected Taken story", 416);
  await mountBoardFrame(boardWork([], { taken: [taken] }), wide);
  await boardReading.selectStory(taken.title);

  await start().click();

  await expect
    .element(
      page.getByRole("dialog", {
        name: "Start a session in Open Dough in Claude Code",
        exact: true,
      }),
    )
    .toBeVisible();
});

test("the project row keeps its direction and Checked time without Refresh or a Start session button", async () => {
  await mountBoardFrame(
    boardWork([], {
      direction: "Keep publication easy to follow.",
      confirmedAt: "2026-11-29T10:02:00.000Z",
    }),
    wide,
  );

  const controls = [
    page.getByRole("heading", { name: "Near-future direction" }),
    page.getByText(/^Checked /),
  ];
  for (const control of controls) {
    await expect.element(control).toBeVisible();
    expect(control.element().closest(".project-actions")).not.toBeNull();
  }
  await expect
    .element(page.getByRole("button", { name: "Refresh" }))
    .not.toBeInTheDocument();
  await expect
    .element(page.getByRole("button", { name: "Start session in Open Dough" }))
    .toHaveLength(1);
  expect(start().element().closest(".project-actions")).toBeNull();
});

test("Dashboard actions stay below the banner in Intent and the launcher stays mounted across perspectives", async () => {
  await mountBoardFrame(boardWork([]), wide);
  const launcher = start().element();

  await page.getByRole("radio", { name: "Intent", exact: true }).click();

  await expect
    .element(page.getByRole("main", { name: "Intent" }))
    .toBeVisible();
  await expect.element(start()).toBeVisible();
  expect(box(actions()).top).toBeCloseTo(
    box(page.getByRole("banner")).bottom,
    0,
  );
  expect(start().element()).toBe(launcher);

  await page.getByRole("radio", { name: "Development", exact: true }).click();

  await expect.element(start()).toBeVisible();
  expect(start().element()).toBe(launcher);
});

test("the agent roster shows Dashboard actions below the banner", async () => {
  await mountBoardFrame(boardWork([]), wide, "roster");

  await expect
    .element(page.getByRole("region", { name: "Agent roster" }))
    .toBeVisible();
  await expect.element(actions()).toBeVisible();
  expect(box(actions()).top).toBeCloseTo(
    box(page.getByRole("banner")).bottom,
    0,
  );
});
