import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// What keeps Recently done's requested range and what starts it again at
// ten. A refresh's old revision answering late changes nothing it shows.
// Opening and closing the terminal and the sidebar, resizing the panel, and
// narrowing the window keep the range, reading nothing; a reload and another
// project start again at ten, and that project's late answer changes
// nothing. A Running Cursor sessions row chosen from another project still
// reveals its done entry through 27:
// ./recently-done-progressive-navigation-cursor.spec.ts. Publications and
// refreshes: ../recentlyDoneRefresh.ts; the authenticated requests
// show which records the Board asked for at each revision.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  shownProjectControl,
  chooseProject,
  parts,
  sessionEntriesIn,
} from "../../dashboard/test-support/dashboardPage.ts";
import { rem, showColumn } from "../../dashboard/test-support/boardPage.ts";
import {
  expectEntries,
  revealAction,
  showLatestAction,
} from "../../dashboard/test-support/recentlyDoneColumn.ts";
import {
  openTerminalControl,
  terminalScreenParts,
} from "../../dashboard/test-support/terminalScreenPage.ts";
import { progressiveStories } from "../../dashboard/test-support/recentlyDoneProgressive.ts";
import {
  opened,
  terminalOf,
  untilPageRests,
} from "../../dashboard/test-support/recentlyDoneProgressivePage.ts";
import { heldPlace } from "../../dashboard/test-support/recentlyDoneProgressiveJourney.ts";
import {
  namesOf,
  refreshedTo,
  retitled,
} from "../../dashboard/test-support/recentlyDoneRefresh.ts";
import {
  focusDivider,
  pressDividerKey,
} from "../../dashboard/test-support/sidePanelWidthPage.ts";
import { sessionsSidebarParts } from "../../dashboard/test-support/sessionsSidebarPage.ts";
import {
  asksForDoneRecord,
  holdDoneRead,
  recordsAsked,
  recordsAskedAt,
  releaseDoneReads,
} from "../../dashboard/test-support/recentlyDoneReads.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { reloadUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { publishOnePygardonStory } from "../../dashboard/test-support/pygardonProject.ts";

test.use({ projectFolders: ["open-dough"] });
test.afterEach(({ page }) => {
  releaseDoneReads(page);
});

const entries = progressiveStories(35);
const storiesThrough = (count: number) =>
  entries.slice(0, count).map(({ path }) => path);

test("an old revision's late record answer changes nothing; the terminal, panel width, sidebar, and a narrow window keep twenty; a reload starts again at ten", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  await page.setViewportSize({ width: 80 * rem, height: 900 });
  await page.clock.install();
  const terminalPlace = 4;
  const terminalStory = entries[terminalPlace - 1];
  const held = entries[12];
  if (!held || !terminalStory) throw new Error("Missing a published story.");
  const changed = retitled(held);
  const atB = entries.map((entry) => (entry.place === 13 ? changed : entry));
  let revisionA = "";
  const asksForHeld = asksForDoneRecord(held.path);
  const { release } = await holdDoneRead(
    page,
    (query) => query.get("revision") === revisionA && asksForHeld(query),
  );
  const { recent, main } = await opened(page, dashboard, entries, {
    nestedIn: terminalPlace,
    history: { afterGitHubStops, later: { B: atB } },
  });
  if (main === undefined) throw new Error("No progressive publication history");
  revisionA = main.firstRevision;
  const twenty = namesOf(atB, 20);

  await revealAction(recent).click();
  await expect(
    recent.getByRole("article", { name: held.identity }),
  ).toContainText("Reading done story…");
  await expect
    .poll(() => recordsAskedAt(page, revisionA).toSorted())
    .toEqual(storiesThrough(20).toSorted());

  await test.step("the new revision asks for the unanswered entries, including the changed record, and the old answer changes nothing", async () => {
    const revisionB = main.publish("B");
    await refreshedTo(page, revisionB);
    await expectEntries(recent, twenty);
    expect(recordsAskedAt(page, revisionB).toSorted()).toEqual(
      storiesThrough(20).slice(10).toSorted(),
    );
    release();
    await untilPageRests(page);
    await expectEntries(recent, twenty);
    expect(recordsAsked(page)).toHaveLength(storiesThrough(20).length + 10);
  });
  const asked = recordsAsked(page).length;

  await test.step("opening a terminal, resizing its panel, closing it, opening and closing the sidebar, and a narrow window keep twenty, reading nothing", async () => {
    const terminal = terminalOf(page);
    await openTerminalControl(
      sessionEntriesIn(storyCard(recent, terminalStory.title)).first(),
    ).click();
    await expect(terminalScreenParts(terminal).rows).toContainText("attached");
    await expectEntries(recent, twenty);
    await focusDivider(page);
    await pressDividerKey(page, "ArrowLeft", 2);
    await expectEntries(recent, twenty);
    await closeSidePanel(terminal, { using: "mouse" });
    await expect(terminal).toHaveCount(0);
    await expectEntries(recent, twenty);
    const { button } = sessionsSidebarParts(page);
    await button.click();
    await button.click();
    await expectEntries(recent, twenty);
    await page.setViewportSize({ width: 40 * rem, height: 900 });
    await showColumn(page, "Recently done");
    await expectEntries(recent, twenty);
    await page.setViewportSize({ width: 80 * rem, height: 900 });
    await expectEntries(recent, twenty);
    await untilPageRests(page);
    expect(recordsAsked(page)).toHaveLength(asked);
  });

  await test.step("a reload shows the latest ten again", async () => {
    await reloadUntilRead(page);
    await expectEntries(recent, namesOf(atB, 10));
    await expect(revealAction(recent)).toHaveText(
      "Show 10 of 25 older entries",
    );
    const tail = new Set(storiesThrough(35).slice(storiesThrough(10).length));
    expect(
      recordsAsked(page)
        .slice(asked)
        .filter((path) => tail.has(path)),
    ).toEqual([]);
  });
});

test("Show latest 10 restores the first ten published Done stories without reading them again", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const { recent, main } =
    await test.step("Given the Board opens over a published Done catalog", async () => {
      await page.setViewportSize({ width: 80 * rem, height: 900 });
      return opened(page, dashboard, entries, {
        history: { afterGitHubStops, later: {} },
      });
    });
  await test.step("And the developer shows ten older entries", () =>
    revealAction(recent).click());
  const { revision, asked } =
    await test.step("And the Board has read the twenty visible stories", async () => {
      if (!main) throw new Error("No progressive publication history");
      await expectEntries(recent, namesOf(entries, 20));
      return {
        revision: main.firstRevision,
        asked: recordsAskedAt(page, main.firstRevision),
      };
    });

  await test.step("When the developer chooses Show latest 10", () =>
    showLatestAction(recent).click());
  await test.step("Then only the latest ten stories are visible", () =>
    expectEntries(recent, namesOf(entries, 10)));
  await test.step("And the Board does not read those stories again", async () => {
    await untilPageRests(page);
    expect(recordsAskedAt(page, revision)).toEqual(asked);
  });
});

test("choosing another project while a revealed batch is read shows that project, which the late answer leaves alone, and Open Dough starts again at ten", async ({
  afterGitHubStops,
  page,
  dashboard,
}) => {
  await page.setViewportSize({ width: 80 * rem, height: 900 });
  await publishOnePygardonStory(page, afterGitHubStops);
  const held = entries[heldPlace - 1];
  if (!held) throw new Error("Missing the held Done story.");
  const { release } = await holdDoneRead(page, asksForDoneRecord(held.path));
  const { recent } = await opened(page, dashboard, entries);
  const { backlog } = parts(page);
  await revealAction(recent).click();
  await expectEntries(recent, namesOf(entries, 20));
  await revealAction(recent).click();
  await expect(storyCard(recent, held.identity)).toContainText(
    "Reading done story…",
  );
  // Every demanded record has been asked for, the held one unanswered;
  // leaving Open Dough abandons the read.
  await expect
    .poll(() => recordsAsked(page).toSorted())
    .toEqual(storiesThrough(30).toSorted());
  const asked = recordsAsked(page).length;
  await chooseProject(page, "Pygardon");
  await expect(backlog).toContainText("A Pygardon story");
  release();
  await untilPageRests(page);
  await expect(shownProjectControl(page)).toBeFocused();
  await expect(recent).not.toContainText("progressive story");
  await chooseProject(page, "Open Dough");
  await expectEntries(recent, namesOf(entries, 10));
  await expect(revealAction(recent)).toHaveText("Show 10 of 25 older entries");
  expect(recordsAsked(page).slice(asked).toSorted()).toEqual(
    storiesThrough(10).toSorted(),
  );
});
