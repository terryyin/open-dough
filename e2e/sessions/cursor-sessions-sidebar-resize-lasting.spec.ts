// How the split chosen with the divider between the Sessions sidebar's two lists
// (./cursor-sessions-sidebar-resize.spec.ts) lasts through a window too short
// for both floors: the divider offers no range and the sidebar scrolls, and
// more room recovers the chosen split. Collapsing, project and view changes
// and closing the sidebar keep it in ./cursor-sessions-sidebar-size-kept.spec.ts.
// The crowded lists' saved sessions and
// runner answers are preconditions only; the held client is real, and
// resizing asks it nothing.
import {
  expandCrowded,
  keyStep,
  runningCursorSplit,
  wide,
} from "../../dashboard/test-support/cursorSessionsSidebarResizePage.ts";
import { expectEveryControlReachable } from "../../dashboard/test-support/pageLayout.ts";
import {
  expectLastInReach,
  listFloor as floor,
} from "../../dashboard/test-support/runningCursorSessionsPage.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";

test.use({ cursorScreen: "working" });

test("where the window is too short for both floors, the divider offers no range and the sidebar scrolls; more room recovers the chosen split", async ({
  page,
  dashboard,
  origin,
  cursor,
}) => {
  const { shown, heldRows, expectNothingChanged } = await expandCrowded(
    page,
    dashboard,
    origin,
    cursor,
  );
  const split = runningCursorSplit(page, shown);
  const { sidebar, divider, list, body } = shown;
  const room = await split.roomOf();
  // What the sidebar's heading, header and padding take from its height.
  const taken = wide.height - room;
  const maximum = await split.valueOf("aria-valuemax");
  await split.dragDivider(-2000);
  await split.keyDivider("ArrowDown", 2);
  const chosen = maximum - 2 * keyStep;
  await split.expectSplit(room, chosen);

  await test.step("less room fits the chosen split within the floors", async () => {
    const height = Math.ceil(taken + 2 * floor + 40);
    await page.setViewportSize({ width: wide.width, height });
    await expect(divider).toHaveAttribute("aria-valuemax", String(floor + 40));
    await split.expectCursorHeight(height - taken, floor + 40);
  });

  await test.step("too little room for both floors: the divider offers no range, and both lists and the header stay in reach by scrolling", async () => {
    await page.setViewportSize({
      width: wide.width,
      height: Math.floor(taken + 2 * floor - 40),
    });
    await expect(divider).toBeDisabled();
    // Nothing to say or to take the keyboard for.
    expect(await divider.getAttribute("aria-valuenow")).toBeNull();
    expect(await divider.getAttribute("tabindex")).toBeNull();
    for (const area of [list, body])
      expect(await split.heightOf(area)).toBeCloseTo(floor, 0);
    expect(
      await sidebar.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      ),
    ).toBe(true);
    await expectEveryControlReachable(sidebar);
    await expectLastInReach([
      [list, shown.entries.last()],
      [body, heldRows.last()],
    ]);
  });

  await test.step("a narrow window too short for both floors offers no range either", async () => {
    await page.setViewportSize({ width: 320, height: 256 });
    await expect(divider).toBeDisabled();
    await expectEveryControlReachable(sidebar);
  });

  await test.step("more room offers the range again and recovers the chosen split", async () => {
    await page.setViewportSize(wide);
    await expect(divider).toBeEnabled();
    await expect(divider).toHaveAttribute("aria-valuemax", String(maximum));
    await split.expectCursorHeight(room, chosen);
  });

  expectNothingChanged();
});
