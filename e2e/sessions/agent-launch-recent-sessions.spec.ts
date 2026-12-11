import { entryTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";
// Recently done, under its heading and describing text, retains the closed
// session while active story cards hold their open sessions, on a
// committed origin from ../../dashboard/test-support/launchJourney.ts: an
// retained entry names its story, workflow, launch time, and session with Open
// terminal; two sessions of one story remain distinct in their current homes.
// Project switching: ./agent-launch-attention-taken.spec.ts and
// ./agent-launch-story-card-session-states.spec.ts; project placement:
// ../../dashboard/frontend-tests/sessions/board-done-session-placement.spec.ts.
// First-read wording: ./sessions-sidebar-reading.spec.ts.
// That entries stay through Preparing, the
// Take, and completion is ./agent-launch-story-card-sessions.spec.ts, and each
// entry's state is
// ../../dashboard/backend-tests/sessions/session-reading-rule.spec.ts.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import {
  storyCardSessions,
  storyCardSessionName,
  storyCardSessionOf,
  expectMembership,
  parts,
  sessionNamedBy,
  shownDoneSessionEntriesOf,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  notRefinedIdentity,
  notRefinedStory,
  publishStoryColumnsJourney,
  readyIdentity,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  openStoryColumnsJourney,
  type Workflow,
} from "../../dashboard/test-support/storyColumnsPage.ts";
import {
  briefDoneRenameWait,
  idleBetweenSteps,
  markDoneAnyway,
} from "../../dashboard/test-support/support/markDone.ts";

test.use({
  projectFolders: ["open-dough"],
  extraEnv: briefDoneRenameWait,
});

test.describe("retained launches in their current column homes", () => {
  let columnsJourney: StoryColumnsJourney;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );

  test("lists the closed launch in the unfinished card's Done history and open launches on their cards with workflow, time, session, and Open terminal", async ({
    page,
    dashboard,
  }) => {
    const { card, settled } = await openStoryColumnsJourney(
      page,
      columnsJourney,
    );
    const { recentlyDone: recent } = parts(page);
    const entries = recent.getByRole("article");
    const expectEntries = async (
      sessions: readonly (readonly [
        title: string,
        workflow: Workflow,
        sessionId: string,
      ])[],
    ) => {
      await expect(entries).toHaveCount(0);
      for (const [title, workflow] of sessions) {
        const closed = title === readyStory && workflow === "Refinement";
        const entry = closed
          ? await shownDoneSessionEntriesOf(page, title)
          : storyCardSessionOf(card(title), workflow);
        await expect(entry).toHaveAccessibleName(
          storyCardSessionName(workflow),
        );
        await expect(await entryTerminalControl(entry)).toBeVisible();
      }
    };
    const queued = [takenStory, readyStory, notRefinedStory];
    await expectMembership(page, { taken: [], backlog: queued });
    await settled();
    await expect(recent.getByRole("heading", { level: 2 })).toHaveText(
      "Recently done",
    );
    await expect(recent.locator("> p").first()).toHaveText(
      "Done stories for this project, newest first. Local sessions appear on their story cards.",
    );
    await expect(recent).toContainText(
      "No sessions launched from this dashboard are kept.",
    );

    const { sessionId: refinement } = await composeSession(
      dashboard,
      "open-dough",
      {
        identity: readyIdentity,
        title: readyStory,
        workflow: "refinement",
      },
    );
    await page.reload();
    await settled();
    await expect(storyCardSessions(card(readyStory))).toHaveCount(1);
    const refinementEntry = storyCardSessionOf(card(readyStory), "Refinement");
    expect(await sessionNamedBy(refinementEntry)).toBe(refinement);
    idleBetweenSteps(dashboard, refinement);
    await markDoneAnyway(storyCardSessions(card(readyStory)));
    await expect(storyCardSessions(card(readyStory))).toHaveCount(0);
    const startedAt = Date.now();
    const { sessionId: execution } = await composeSession(
      dashboard,
      "open-dough",
      {
        identity: readyIdentity,
        title: readyStory,
        startedAt: startedAt - 1_000,
      },
    );
    const { sessionId: newestExecution } = await composeSession(
      dashboard,
      "open-dough",
      {
        identity: notRefinedIdentity,
        title: notRefinedStory,
        startedAt,
      },
    );
    await page.reload();
    await settled();
    const sessions = [
      [notRefinedStory, "Execution", newestExecution],
      [readyStory, "Execution", execution],
      [readyStory, "Refinement", refinement],
    ] as const;
    await expect(storyCardSessions(card(readyStory))).toHaveCount(1);
    await expect(storyCardSessions(card(notRefinedStory))).toHaveCount(1);
    await expectEntries(sessions);
    expect(new Set(sessions.map(([, , id]) => id)).size).toBe(3);
    await expectMembership(page, { taken: [], backlog: queued });

    await test.step("an entry's card names its story", async () => {
      await expect(card(notRefinedStory)).toHaveAttribute(
        "data-story-card",
        notRefinedIdentity,
      );
    });

    expect(dashboard.claudeLaunchCalls()).toEqual([]);
  });
});
