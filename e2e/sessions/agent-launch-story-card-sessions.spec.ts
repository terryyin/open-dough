import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// A story's card lists its unclosed sessions in every column origin shows it,
// beside Start actions that stay disabled, through reloads. Published completion
// moves open sessions with their card. Start availability after Mark as done or Delete record is
// ../launches/agent-launch-story-card-open-session.spec.ts.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { sessionKey } from "../../dashboard/src/sessionReference.ts";
import { composeSession } from "../../dashboard/test-support/agentTerminalBoundary.ts";
import {
  storyCardSessions,
  expectMembership,
  parts,
  sessionEntriesIn,
  sessionEntryShowing,
  expectSessionReads,
  workingByCardBorder,
  shownDoneSessionEntriesOf,
  storyCardDoneDisclosure,
} from "../../dashboard/test-support/dashboardPage.ts";
import { expectSessionEntryInCardText } from "../../dashboard/test-support/pageColours.ts";
import {
  notRefinedStory,
  publishStoryColumnsJourney,
  readyStory,
  takenStory,
  type StoryColumnsJourney,
} from "../../dashboard/test-support/launchJourney.ts";
import {
  expectStartsReplaced,
  openQueuedStoryCards,
  storyCardSessionListing,
  queuedStories as queued,
} from "../../dashboard/test-support/storyCardSessionListing.ts";
import { openDoughWorkingSessions } from "../../dashboard/test-support/storyCardOpenSessions.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { storyWorkflow } from "../../dashboard/test-support/storyColumnsPage.ts";
import {
  briefDoneRenameWait,
  idleBetweenSteps,
  markDoneAnyway,
} from "../../dashboard/test-support/support/markDone.ts";
import {
  terminalPanel,
  terminalScreenParts,
  openTerminalFromEntry,
} from "../../dashboard/test-support/terminalScreenPage.ts";

test.use({
  projectFolders: ["open-dough"],
  extraEnv: briefDoneRenameWait,
});

test.describe("a story's card as origin publishes what its sessions do", () => {
  let columnsJourney: StoryColumnsJourney;
  let opened: Awaited<ReturnType<typeof openQueuedStoryCards>>;
  let listed: Map<
    string,
    { workflow: "Execution" | "Refinement"; session: string; key: string }[]
  >;
  let expectListed: ReturnType<typeof storyCardSessionListing>;
  test.beforeAll(async () => {
    columnsJourney = await publishStoryColumnsJourney();
  });
  test.afterAll(() =>
    (columnsJourney as StoryColumnsJourney | undefined)?.cleanup(),
  );
  test.beforeEach(async ({ page, dashboard }) => {
    listed = new Map();
    for (const {
      project,
      identity,
      title,
      workflow,
    } of openDoughWorkingSessions) {
      const { sessionId } = await composeSession(dashboard, project, {
        identity,
        title,
        workflow: storyWorkflow(workflow),
      });
      const key = sessionKey({ host: "claude", sessionId });
      listed.set(title, [{ workflow, session: sessionId, key }]);
    }
    opened = await openQueuedStoryCards(page, columnsJourney);
    expectListed = storyCardSessionListing(page, opened.card, listed);
    await expectListed();
  });
  test("a card keeps its unclosed sessions in place of Starts through Preparing and Taken, each reloaded", async ({
    page,
    dashboard,
  }) => {
    await test.step("Then the queued card lists its working session", async () => {
      const newest = storyCardSessions(opened.card(readyStory)).first();
      await expectSessionReads(newest, workingByCardBorder);
      await expect(newest).not.toContainText(readyStory);
    });
    await test.step("And queued cards list their own sessions in place of Starts", async () => {
      await expectListed();
      await expectStartsReplaced(opened.action, queued);
      await expect(sessionEntriesIn(parts(page).recentlyDone)).toHaveCount(0);
    });
    await test.step("And no sessions have launched", () => {
      expect(dashboard.claudeLaunchCalls()).toEqual([]);
    });

    await test.step("When origin publishes Preparing", async () => {
      await opened.show(columnsJourney.preparing);
    });
    await test.step("Then Preparing keeps the story in Backlog", async () => {
      await expectMembership(page, { taken: [], backlog: queued });
      await expect(
        opened.card(readyStory).getByText("Preparing", { exact: true }),
      ).toBeVisible();
    });
    await test.step("And sessions stay beside the card's text in place of Starts", async () => {
      await expectListed();
      await expectStartsReplaced(opened.action, queued);
      await expectSessionEntryInCardText(
        storyCardSessions(opened.card(readyStory)),
      );
    });
    await test.step("When the developer reloads the Preparing card", async () => {
      await page.reload();
      await opened.settled();
      await expectListed();
    });
    await test.step("Then no sessions have launched", () => {
      expect(dashboard.claudeLaunchCalls()).toEqual([]);
    });

    const backlog = [takenStory, notRefinedStory];
    await test.step("When origin publishes the Take", async () => {
      await opened.show(columnsJourney.taken);
    });
    const takenStoryCard =
      await test.step("Then the story moves to Taken", async () => {
        await expectMembership(page, { taken: [readyStory], backlog });
        return storyCard(parts(page).taken, readyStory);
      });
    await test.step("And its own session stays with it", async () => {
      await expect(storyCardSessions(takenStoryCard)).toHaveCount(1);
    });
    await test.step("And every card keeps its own sessions and no Start", async () => {
      await expectListed([readyStory, ...backlog]);
      await expectStartsReplaced(opened.action, backlog);
      await expect(
        takenStoryCard.getByRole("button", { name: /^Start / }),
      ).toHaveCount(0);
    });
    await test.step("And the Taken session is in its card's text", async () => {
      await expectSessionEntryInCardText(
        storyCardSessions(takenStoryCard).first(),
      );
    });
    await test.step("When the developer reloads the Taken card", async () => {
      await page.reload();
      await expectMembership(page, { taken: [readyStory], backlog });
      await opened.settled();
    });
    await test.step("Then every card still lists its own sessions", async () => {
      await expectListed([readyStory, ...backlog]);
      expect(dashboard.claudeLaunchCalls()).toEqual([]);
    });
  });

  test("published completion moves open sessions into the Done card, and Mark as done retains a session on its unfinished Backlog card", async ({
    page,
    dashboard,
  }) => {
    const { settled, show, card } = opened;
    const { recentlyDone } = parts(page);
    const launches = () => dashboard.claudeLaunchCalls();
    const completed = { taken: [readyStory], backlog: [takenStory] };
    await show(columnsJourney.taken, { reload: false });
    await expectMembership(page, {
      taken: [readyStory],
      backlog: [takenStory, notRefinedStory],
    });

    await test.step("completion moves the open session to its Done card and returning the story restores its card without reattaching", async () => {
      const key = listed.get(notRefinedStory)?.[0]?.key;
      const native = listed.get(notRefinedStory)?.[0]?.session;
      if (!key || !native) throw new Error("No completed story session");
      await openTerminalFromEntry(storyCardSessions(card(notRefinedStory)));
      const panel = terminalPanel(page);
      await expect(terminalScreenParts(panel).rows).toContainText("attached");
      const attaches = dashboard.claudeAttaches().length;
      await show(columnsJourney.completed, { reload: false });
      await expectMembership(page, completed);
      const onBoard = sessionEntryShowing(parts(page).board, key);
      const doneCard = recentlyDone.getByRole("article", {
        name: notRefinedStory,
        exact: true,
      });
      const local = sessionEntryShowing(doneCard, key);
      await expect(local).toBeAttached();
      await expect(local).toContainText("Shown in terminal");
      await expect(doneCard).toBeVisible();
      await expect(sessionEntriesIn(doneCard)).toHaveCount(1);
      await expect(onBoard).toHaveCount(1);
      await show(columnsJourney.taken, { reload: false });
      await expectListed([readyStory, takenStory, notRefinedStory]);
      await expect(storyCardSessions(card(notRefinedStory))).toContainText(
        "Shown in terminal",
      );
      expect(dashboard.claudeAttaches()).toHaveLength(attaches);
      await show(columnsJourney.completed, { reload: false });
      await closeSidePanel(panel, { using: "mouse" });
      await expect(local).toBeFocused();
      await page.reload();
      await expectMembership(page, completed);
      await expect(local).toBeAttached();
      await expectListed([readyStory, takenStory]);
      await expect(sessionEntriesIn(recentlyDone)).toHaveCount(1);
    });

    await test.step("Mark as done retains the same session in the unfinished card's Done history while its story stays in Backlog, through reload", async () => {
      const closed = listed.get(takenStory)?.[0];
      if (closed === undefined) throw new Error("No recorded refinement");
      idleBetweenSteps(dashboard, closed.session);
      await markDoneAnyway(storyCardSessions(card(takenStory)));
      listed.set(takenStory, []);
      await expect(sessionEntriesIn(recentlyDone)).toHaveCount(1);
      await shownDoneSessionEntriesOf(page, takenStory);
      const retained = sessionEntryShowing(card(takenStory), closed.key);
      await expect(retained).toHaveCount(1);
      await expectListed([readyStory, takenStory]);
      await expect(
        sessionEntryShowing(parts(page).board, closed.key),
      ).toHaveCount(1);
      await page.reload();
      await settled();
      await expectMembership(page, completed);
      await expectListed([readyStory, takenStory]);
      await expect(storyCardDoneDisclosure(card(takenStory))).toContainText(
        "1",
      );
      await shownDoneSessionEntriesOf(page, takenStory);
    });

    expect(launches()).toEqual([]);
  });
});
