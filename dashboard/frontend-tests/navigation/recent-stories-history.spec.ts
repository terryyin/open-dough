import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { recentStoriesKey } from "../../src/recentStories.ts";
import { withFramePreference } from "../../test-support/component-mount/framePreferences.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { boardReading, columns, storyCard } from "./board-reading-page.ts";
import {
  answerTerminal,
  closeTerminal,
  openFromSessionsSidebar,
  openRecord,
} from "./board-session-view.ts";
import { boardWork, story } from "./board-work.ts";
import {
  banner,
  expectBannerRow,
  projectChoices,
} from "./dashboard-header-reading.ts";
import {
  activate,
  dismissWithEscape,
  popover,
  recent,
  showsRecentStoriesSelection,
  showsEmptyHistory,
  showsHistory,
} from "./recent-stories-frame.ts";
import { withWidthStorage } from "./side-panel-width-view.ts";

const viewport = { width: 1280, height: 800 };
const openDough = "Open Dough";
const queued = story("Read the queued execution", 901);
const taken = story("Inspect the running execution", 902);

test("Recent stories tracks card and Side panel selections, order, clearing and dismissal", async () => {
  withFramePreference(recentStoriesKey, null);
  withWidthStorage();
  answerTerminal();
  const answer = makeMe.aMachineAnswer
    .observingOpen(openRecord(taken))
    .please();
  await mountBoardFrame(
    boardWork([queued], { taken: [taken] }),
    viewport,
    "stories",
    { answer },
  );
  await showsRecentStoriesSelection();
  await expectBannerRow(projectChoices);
  await activate(recent);
  await showsEmptyHistory();
  await dismissWithEscape();

  await boardReading.selectStory(queued.title);
  const running = storyCard(taken.title);
  await openFromSessionsSidebar(taken.title);
  await boardReading.expectStoryHighlight(running);
  await closeTerminal();
  await boardReading.shows(columns, []);
  await boardReading.selectStory(queued.title);
  await showsRecentStoriesSelection(queued.identity);
  await activate(recent);
  await showsHistory([
    [openDough, queued.identity, true],
    [openDough, taken.identity, false],
  ]);
  await dismissWithEscape();

  await boardReading.selectStory(queued.title, false);
  await showsRecentStoriesSelection();
  await activate(recent);
  await showsHistory([
    [openDough, queued.identity, false],
    [openDough, taken.identity, false],
  ]);
  await dismissWithEscape();
  await boardReading.selectStory(queued.title);
  await activate(recent);
  await dismissWithEscape();
  await boardReading.expectStoryHighlight(storyCard(queued.title));
  await showsRecentStoriesSelection(queued.identity);
  await activate(recent);
  await banner.click({ position: { x: 4, y: 4 } });
  await expect.element(popover).not.toBeInTheDocument();
  await expect.element(recent).toHaveFocus();
  await boardReading.expectStoryHighlight(storyCard(queued.title));
});
