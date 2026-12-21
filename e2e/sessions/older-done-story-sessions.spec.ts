// A Done story older than the ten the Board opens with: its sessions are not
// read until Show older brings the story, and then its session opens its
// report and the story offers Follow up.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { storyCardSessions } from "../../dashboard/test-support/dashboardPage.ts";
import { revealAction } from "../../dashboard/test-support/recentlyDoneColumn.ts";
import {
  placedAt,
  progressiveStories,
} from "../../dashboard/test-support/recentlyDoneProgressive.ts";
import { opened } from "../../dashboard/test-support/recentlyDoneProgressivePage.ts";
import {
  openSelectedDoneFollowUp,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  expect,
  test,
} from "../../dashboard/test-support/support/cursorStart.ts";
import { watchListedSessions } from "../../dashboard/test-support/support/overviewAnswerFacts.ts";
import {
  expectExpanded,
  messagePartOf,
} from "../../dashboard/test-support/support/sessionMessagePart.ts";

test.use({ projectFolders: ["open-dough"], cursorScreen: "working" });

const stories = progressiveStories(12);
const [newest, older] = [stories[0], stories[11]];
if (newest === undefined || older === undefined) throw new Error("No stories.");
const message = "Please check the older story's wording.";

const sessionOf = (story: typeof older, sessionId: string, now: number) =>
  makeMe.aLaunchRecord
    .executing(story)
    .inClaudeSession({ sessionId })
    .launchedAt(placedAt(now, story.place + 1))
    .completedWith({ message })
    .markedDoneAt(placedAt(now, story.place))
    .please();

test("an older Done story brings its session, report and Follow up when Show older shows it", async ({
  page,
  dashboard,
}) => {
  const { recent, listedSessions } =
    await test.step("Given the Board with twelve Done stories", async () => ({
      listedSessions: watchListedSessions(page),
      ...(await opened(page, dashboard, stories, {
        also: (now) => [
          sessionOf(newest, "of-the-newest", now),
          sessionOf(older, "of-the-older", now),
        ],
      })),
    }));
  await test.step("And only the shown stories' sessions are read", async () => {
    await expect(
      storyCardSessions(storyCard(recent, newest.title)),
    ).toHaveCount(1);
    expect(await listedSessions()).toEqual(["of-the-newest"]);
  });

  await test.step("When I show the older stories", () =>
    revealAction(recent).click());

  const card = storyCard(recent, older.title);
  const session = storyCardSessions(card);
  await test.step("Then the older story's session opens its report", async () => {
    await expect(session).toHaveCount(1);
    const report = messagePartOf(session);
    await report.heading.click();
    await expectExpanded(report, "Completed with attention", message);
  });
  await test.step("And the story offers Follow up", async () => {
    const { dialog } = await openSelectedDoneFollowUp(card);
    await expect(dialog).toContainText(older.title);
  });
});
