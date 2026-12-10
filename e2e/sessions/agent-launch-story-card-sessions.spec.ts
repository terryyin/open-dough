import { closeSidePanel } from "../../dashboard/test-support/sidePanelFrame.ts";
// Unclosed sessions stay with their cards through published changes and reloads.
// Live-card Done/Start and Delete/Start: ../launches/agent-launch-story-card-open-session.spec.ts.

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
import { expectEntries } from "../../dashboard/test-support/recentlyDoneColumn.ts";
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
import { markDoneAnyway } from "../../dashboard/test-support/support/markDone.ts";
import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import {
  terminalPanel,
  terminalScreenParts,
  openTerminalFromEntry,
  openTerminalControl,
} from "../../dashboard/test-support/terminalScreenPage.ts";

test.use({ projectFolders: ["open-dough"] });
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
    const { card, action, settled, show } = opened;
    await test.step("Then the queued card lists its working session", async () => {
      const newest = storyCardSessions(card(readyStory)).first();
      await expectSessionReads(newest, workingByCardBorder);
      await expect(newest).not.toContainText(readyStory);
    });
    await test.step("And queued cards offer no Start", async () => {
      await expectStartsReplaced(action, queued);
      await expect(sessionEntriesIn(parts(page).recentlyDone)).toHaveCount(0);
    });
    await test.step("When origin publishes Preparing", async () => {
      await show(columnsJourney.preparing);
    });
    await test.step("Then Preparing keeps the story in Backlog", async () => {
      await expectMembership(page, { taken: [], backlog: queued });
      await expect(
        card(readyStory).getByText("Preparing", { exact: true }),
      ).toBeVisible();
    });
    await test.step("And sessions stay beside the card's text in place of Starts", async () => {
      await expectListed();
      await expectStartsReplaced(action, queued);
      await expectSessionEntryInCardText(storyCardSessions(card(readyStory)));
    });
    await test.step("When the developer reloads the Preparing card", async () => {
      await page.reload();
      await settled();
      await expectListed();
    });
    const backlog = [takenStory, notRefinedStory];
    await test.step("When origin publishes the Take", async () => {
      await show(columnsJourney.taken);
    });
    await test.step("Then the story moves to Taken", async () => {
      await expectMembership(page, { taken: [readyStory], backlog });
    });
    const takenStoryCard = storyCard(parts(page).taken, readyStory);
    await test.step("And every card keeps its own sessions and no Start", async () => {
      await expectListed([readyStory, ...backlog]);
      await expectStartsReplaced(action, backlog);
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
      await settled();
    });
    await test.step("Then every card still lists its own sessions", async () => {
      await expectListed([readyStory, ...backlog]);
      expect(dashboard.claudeLaunchCalls()).toEqual([]);
    });
  });

  test("published completion moves open sessions into the Done card, and Mark as done retains an unavailable session with its reason on the unfinished Backlog card", async ({
    page,
    dashboard,
  }) => {
    const { settled, show, card } = opened;
    const { recentlyDone } = parts(page);
    const completed = { taken: [readyStory], backlog: [takenStory] };
    const closed = listed.get(takenStory)?.[0];
    if (!closed) throw new Error("No recorded refinement");
    await show(columnsJourney.taken, { reload: false });
    await expectMembership(page, {
      taken: [readyStory],
      backlog: [takenStory, notRefinedStory],
    });

    await test.step("completion moves the open session to its Done card and returning the story restores its card without reattaching", async () => {
      const key = listed.get(notRefinedStory)?.[0]?.key;
      if (!key) throw new Error("No completed story session");
      await openTerminalFromEntry(storyCardSessions(card(notRefinedStory)));
      const panel = terminalPanel(page);
      await expect(terminalScreenParts(panel).rows).toContainText("attached");
      const attaches = dashboard.claudeAttaches().length;
      await show(columnsJourney.completed, { reload: false });
      await expectMembership(page, completed);
      const onBoard = sessionEntryShowing(parts(page).board, key);
      const doneCard = storyCard(recentlyDone, notRefinedStory);
      const local = sessionEntryShowing(doneCard, key);
      await expect(local).toContainText("Shown in terminal");
      await expect(doneCard).toBeVisible();
      await expect(sessionEntriesIn(doneCard)).toHaveCount(1);
      await expect(onBoard).toHaveCount(1);
      await show(columnsJourney.taken, { reload: false });
      await expectListed([readyStory, takenStory, notRefinedStory]);
      await expect(onBoard).toContainText("Shown in terminal");
      expect(dashboard.claudeAttaches()).toHaveLength(attaches);
      await show(columnsJourney.completed, { reload: false });
      await closeSidePanel(panel, { using: "mouse" });
      await expect(local).toBeFocused();
      dashboard.claudeSessionBecomes(closed.session, "forgotten");
      await page.reload();
      await expectMembership(page, completed);
      await expect(local).toBeAttached();
      await expectListed([readyStory, takenStory]);
      await expect(sessionEntriesIn(recentlyDone)).toHaveCount(1);
    });

    const entry = storyCardSessions(card(takenStory));
    const disclosure = storyCardDoneDisclosure(card(takenStory));
    const retained = sessionEntryShowing(card(takenStory), closed.key);
    const attaches = dashboard.claudeAttaches().length;
    const stops = dashboard.claudeStopCalls().length;
    await test.step("When the developer marks the unavailable session done", async () => {
      await expectSessionReads(entry, "Session unavailable");
      await markDoneAnyway(entry);
      listed.set(takenStory, []);
    });
    await test.step("Then its Done history retains the session with the rename cause", async () => {
      await expect(disclosure).toContainText("1");
      await shownDoneSessionEntriesOf(page, takenStory);
      await Promise.all([
        expect(retained).toHaveCount(1),
        expectSessionReads(retained, "Done"),
        expect(retained).toContainText(
          "Claude Code rename failed: The session is no longer running, so it was not renamed.",
        ),
      ]);
    });
    await test.step("And the developer can retry Done and Start, but not open the terminal", async () => {
      await expect(await sessionAction(retained, "Mark as done")).toBeEnabled();
      await expect(openTerminalControl(retained)).toHaveCount(0);
      await expect(await opened.action(takenStory, "Execution")).toBeEnabled();
    });
    await test.step("And the native session has not been attached or stopped", () => {
      expect(dashboard.claudeAttaches()).toHaveLength(attaches);
      expect(dashboard.claudeStopCalls()).toHaveLength(stops);
    });
    await test.step("And its story remains in Backlog without a duplicate session", async () => {
      await expectMembership(page, completed);
      await expectListed([readyStory, takenStory]);
      await Promise.all([
        expectEntries(recentlyDone, [notRefinedStory]),
        expect(sessionEntriesIn(recentlyDone)).toHaveCount(1),
        expect(sessionEntryShowing(parts(page).board, closed.key)).toHaveCount(
          1,
        ),
      ]);
    });
    await test.step("When the developer reloads", async () => {
      await page.reload();
      await settled();
      await expectMembership(page, completed);
    });
    await test.step("Then the same history remains on the unfinished card", async () => {
      await expectListed([readyStory, takenStory]);
      await shownDoneSessionEntriesOf(page, takenStory);
      await Promise.all([
        expect(disclosure).toContainText("1"),
        expect(retained).toHaveCount(1),
        expectEntries(recentlyDone, [notRefinedStory]),
        expect(sessionEntriesIn(recentlyDone)).toHaveCount(1),
      ]);
    });
    expect(dashboard.claudeLaunchCalls()).toEqual([]);
  });
});
