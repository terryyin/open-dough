// Recent stories in Dashboard actions: the button and its popover list of
// recently selected stories (../src/recentStoriesControl.tsx).

import { expect, type Locator, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { storySummary } from "./intentModePage.ts";
import { reviewCurrentScope } from "./reviewChangesPage.ts";

export function recentStoriesButton(page: Page): Locator {
  return parts(page).recentStories;
}

export function recentStoriesPopover(page: Page): Locator {
  return page.getByRole("dialog", { name: "Recent stories", exact: true });
}

// Browser mirror of ../src/pageMovement.ts `startIsReadable` (readingBounds
// start rule) for Recent stories return settle and scroll preconditions.
async function startIsReadable(part: Locator): Promise<boolean> {
  return part.evaluate((element) => {
    const region = element.closest<HTMLElement>(
      ".board-scroll, .roster-scroll, .intent-scroll",
    );
    const at = element.getBoundingClientRect();
    const box = region?.getBoundingClientRect();
    const padding = getComputedStyle(region ?? document.documentElement);
    const top =
      (box?.top ?? 0) + (Number.parseFloat(padding.scrollPaddingTop) || 0);
    const bottom =
      (box?.bottom ?? innerHeight) -
      (Number.parseFloat(padding.scrollPaddingBottom) || 0);
    const left = box?.left ?? 0;
    const right = box?.right ?? innerWidth;
    const visibleOn = (start: number, end: number, low: number, high: number) =>
      ((start + end) / 2 >= low && (start + end) / 2 <= high) ||
      (start <= low && end >= high);
    return (
      at.top >= top &&
      at.top <= bottom &&
      visibleOn(at.left, at.right, left, right)
    );
  });
}

async function selectedStoryStartReadable(page: Page): Promise<boolean> {
  const { intent } = parts(page);
  const start =
    (await intent.count()) > 0
      ? storySummary(intent).getByRole("heading", { level: 2 })
      : page.locator(".story-card-selected").first();
  return (await start.count()) === 0 || startIsReadable(start);
}

export async function openRecentStories(page: Page): Promise<Locator> {
  const button = recentStoriesButton(page);
  await button.click();
  const popover = recentStoriesPopover(page);
  // When a selected story's start is out of view, the first click returns to
  // it and leaves the popover closed; wait for that settle, then open.
  if ((await popover.count()) === 0) {
    await expect.poll(() => selectedStoryStartReadable(page)).toBe(true);
    await button.click();
  }
  await expect(popover).toBeVisible();
  return popover;
}

export async function expectRecentStoriesClosed(page: Page) {
  await expect(recentStoriesPopover(page)).toHaveCount(0);
}

export async function dismissRecentStoriesWithEscape(page: Page) {
  await page.keyboard.press("Escape");
  await expectRecentStoriesClosed(page);
}

function storyRows(page: Page, identity: string): Locator {
  return recentStoriesPopover(page)
    .getByRole("list", { name: "Recent stories", exact: true })
    .getByRole("button")
    .filter({ has: page.getByText(identity, { exact: true }) });
}

export function recentStoriesRow(
  page: Page,
  {
    project,
    identity,
  }: {
    readonly project: string;
    readonly identity: string;
  },
): Locator {
  return storyRows(page, identity).filter({
    has: page.getByText(project, { exact: true }),
  });
}

// Chooses the Recent stories row for that project and story identity, then
// waits until the popover has closed.
export async function chooseRecentStory(
  page: Page,
  row: { readonly project: string; readonly identity: string },
) {
  const popover = recentStoriesPopover(page);
  if ((await popover.count()) === 0) await openRecentStories(page);
  await recentStoriesRow(page, row).click();
  await expectRecentStoriesClosed(page);
}

export async function chooseWholeProject(page: Page) {
  const choices = await openRecentStories(page);
  await choices
    .getByRole("button", { name: "Whole project", exact: true })
    .click();
  await expectRecentStoriesClosed(page);
  return parts(page).intent;
}

// Opens the selected story's Story Home: Review changes enters review, then
// Recent stories chooses the whole project and that story again, which a new
// selection opens at CI comparison.
export async function openSelectedStoryHome(page: Page) {
  const label = await recentStoriesButton(page).getAttribute("aria-label");
  const identity = /^Recent stories, (.+) selected$/.exec(label ?? "")?.[1];
  if (identity === undefined) throw new Error(`No story selected: ${label}`);
  await reviewCurrentScope(page);
  await chooseWholeProject(page);
  await openRecentStories(page);
  await storyRows(page, identity).first().click();
  await expectRecentStoriesClosed(page);
  return parts(page).intent;
}
