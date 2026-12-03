// How opening a Sessions sidebar Session entry moves the page: on a narrow
// window under reduced motion it closes the sidebar and moves at once, and a
// pick whose project is left before its stories are read never scrolls. Where
// an entry lands lives in sessions-sidebar-navigation-destinations.spec.ts.
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  closeTerminal,
  terminalPanel,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import {
  chooseProject,
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { doughnutSharedTitle } from "../../dashboard/test-support/doughnutProject.ts";
import {
  publishStoryColumnsJourney,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  expectSessionsSidebar,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  attachesOf,
  expectRevealsSince,
  expectWhollyInView,
  keyboardInside,
  openNavigationJourney,
  revealsOf,
} from "../../dashboard/test-support/sessionNavigationJourney.ts";
import { pygardonStory } from "../../dashboard/test-support/pygardonProject.ts";
import { expectCovering } from "../../dashboard/test-support/sidePanelWidthPage.ts";
import { scrollYOf } from "../../dashboard/test-support/boardPage.ts";

test.describe("opening a Sessions sidebar Session entry, moving the page", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("on a narrow window, under reduced motion, opening an entry closes the sidebar over the page and moves to the story at once", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    const { sessions } = await openNavigationJourney(
      page,
      dashboard,
      columnsJourney,
      afterGitHubStops,
    );
    const { sidebar, button, entry } = sessionsSidebarParts(page);
    const panel = terminalPanel(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 700, height: 900 });
    await button.click();
    await expectSessionsSidebar(page, "open");

    await entry(pygardonStory.title).click();
    await expect(sidebar).toBeHidden();
    await expect(panel.getByRole("heading")).toHaveText(pygardonStory.title);
    await expect
      .poll(() => attachesOf(dashboard, sessions.pygardon))
      .toHaveLength(1);
    await expectCovering(panel);
    expect(await keyboardInside(page, "Terminal")).toBe(true);
    await expect.poll(async () => (await revealsOf(page)).length).not.toBe(0);
    await expectRevealsSince(page, 0, pygardonStory.title, "auto");
    await closeTerminal(panel);
    await expectSessionsSidebar(page, "closed");
    await expect(button).toBeFocused();
    await expectWhollyInView(page, pygardonStory.title);
    await page.setViewportSize({ width: 700, height: 1600 });
    await expectWhollyInView(page, pygardonStory.title);
  });

  test("a pick whose project's stories are left before they are read never scrolls the page to its card", async ({
    page,
    dashboard,
    afterGitHubStops,
  }) => {
    const { holdPygardonOpen } = await openNavigationJourney(
      page,
      dashboard,
      columnsJourney,
      afterGitHubStops,
    );
    const { sidebar, button, entry } = sessionsSidebarParts(page);
    const { backlog } = parts(page);
    const panel = terminalPanel(page);
    await button.click();

    const pygardonOpen = holdPygardonOpen();
    await entry(pygardonStory.title).click();
    await expect(panel.getByRole("heading")).toHaveText(pygardonStory.title);
    if (await sidebar.isVisible()) await button.click();
    await expectSessionsSidebar(page, "closed");
    await chooseProject(page, "Doughnut");
    await expectMembership(page, {
      taken: [],
      backlog: [doughnutSharedTitle],
    });
    await pygardonOpen.release();

    await chooseProject(page, "Pygardon");
    await expect(
      backlog.getByRole("article", { name: pygardonStory.title }),
    ).toBeVisible();
    await expect(panel.getByRole("heading")).toHaveText(pygardonStory.title);
    expect(await revealsOf(page)).toEqual([]);
    expect(await scrollYOf(page)).toBe(0);
  });
});
