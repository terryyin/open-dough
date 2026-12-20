// What following a Session's changes costs the browser's connection while the
// Board and the Sessions sidebar both keep up with it.

import type { Page } from "@playwright/test";
import { agentLaunchEndpoint } from "../../dashboard/src/agentLaunch.ts";
import { machineSessionsRevisionEvent } from "../../dashboard/src/machineSessionsRevision.ts";
import {
  expectSessionReads,
  parts,
  storyCardSessions,
  workingByCardBorder,
} from "../../dashboard/test-support/dashboardPage.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import { holdLaterTrunkTransfers } from "../../dashboard/test-support/laterTrunkTransfers.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { streamServerEnv } from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  expectSessionsSidebarSessionEntryShown,
  openSessionsSidebar,
  sessionsSidebarParts,
} from "../../dashboard/test-support/sessionsSidebarPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { expect } from "../../dashboard/test-support/support/pageTest.ts";
import { launchedStory } from "../../dashboard/test-support/support/reportedLaunch.ts";
import { queuedIdentity } from "../../dashboard/test-support/support/startOrigin.ts";
import {
  publishOrigin,
  takenStoryCard,
  titleA,
} from "../../dashboard/test-support/support/unreadReportPage.ts";
import { watchResponses, watchStreamMessages } from "./browserTraffic.ts";
import { ConnectionMark } from "./connectionMark.ts";
import { test } from "./trafficTest.ts";

// Six unchanged runs each moved exactly 6,622 bytes: for each of the two
// changes a live event and one read of the changed Sessions. The 0.6 kB of
// headroom leaves room for longer headers and is less than one more read, even
// one answered only that nothing changed.
const exchangeLimit = 7_200;

test.use({
  extraEnv: { ...streamServerEnv, DOUGH_ALERT_CHECK_MS: "250" },
});

// Watches the live events that say the Sessions changed, and the reads of the
// Sessions answered. The window has no other cause for such a read: the page
// clock is paused and the opening reads have settled.
async function watchSessionUpdates(page: Page, revision: string) {
  const messages = await watchStreamMessages(page, revision);
  let reads = 0;
  page.on("requestfinished", (request) => {
    const { pathname } = new URL(request.url());
    if (request.method() === "GET" && pathname === agentLaunchEndpoint)
      reads += 1;
  });
  return {
    // Starts watching for one change; the answer waits for its event, then
    // for the read that follows.
    next() {
      const delivered = messages.startWindow();
      const before = reads;
      return async () => {
        await expect
          .poll(() => delivered()[machineSessionsRevisionEvent] ?? 0, {
            message: "live events that the Sessions changed",
          })
          .toBeGreaterThan(0);
        await expect
          .poll(() => reads - before, {
            message: "reads of the Sessions after the live event",
          })
          .toBeGreaterThan(0);
      };
    },
  };
}

test("a Session that needs input and works again updates the Board and the sidebar within its transfer limit", async ({
  page,
  origin,
  dashboard,
  traffic,
}) => {
  const entries = storyCardSessions(takenStoryCard(page, titleA));
  const row = sessionsSidebarParts(page).row(titleA);
  const showsWorking = async () => {
    await expectSessionReads(entries, workingByCardBorder);
    await expectSessionsSidebarSessionEntryShown(row, "Working", "working");
  };

  const { responses, updates } =
    await test.step("Given a published Board with page polling paused", async () => {
      const revision = await publishOrigin(page, origin);
      await pausePageClockAt(page, new Date());
      return {
        responses: watchResponses(page),
        updates: await watchSessionUpdates(page, revision),
      };
    });
  await test.step("And I have it open with the Sessions sidebar", async () => {
    await openUntilRead(page);
    await expect(storyCard(parts(page).backlog, titleA)).toBeVisible();
    await openSessionsSidebar(page);
  });
  const { sessionId } =
    await test.step("And its story has launched a Session", () =>
      launchedStory(dashboard, origin, queuedIdentity, titleA));
  await test.step("And the card and the sidebar show it working", showsWorking);
  await test.step("And the Board is connected to its updates", () =>
    new ConnectionMark(page).shows("connected"));
  // Confirmations that the Board is unchanged follow the server's own pace, so
  // their number would vary with the machine's speed. Each first asks origin;
  // holding that ask keeps them out of the window. Session events do not wait
  // for origin, so they still arrive.
  await test.step("And its next Board confirmation waits for origin", () =>
    holdLaterTrunkTransfers(dashboard.home, defaultRepository).untilHeld());
  await test.step("And its reads have settled", () => responses.settled());

  const { bytes, untilNeedsInputRead } =
    await test.step("When the Session needs input", () => {
      const started = {
        bytes: traffic.startWindow(),
        untilNeedsInputRead: updates.next(),
      };
      dashboard.claudeSessionBecomes(sessionId, "blocked");
      return started;
    });
  await test.step(
    "Then a live event leads the page to read it",
    untilNeedsInputRead,
  );
  await test.step("And the card and the sidebar show that input is needed", async () => {
    await expectSessionReads(entries, "Needs input");
    await expectSessionsSidebarSessionEntryShown(
      row,
      "Needs input",
      "needs-input",
    );
  });
  await test.step("And that update has settled", () => responses.settled());

  const untilWorkingRead =
    await test.step("When the Session works again", () => {
      const untilRead = updates.next();
      dashboard.claudeSessionBecomes(sessionId, "working");
      return untilRead;
    });
  await test.step(
    "Then a live event leads the page to read it again",
    untilWorkingRead,
  );
  await test.step("And the card and the sidebar show it working", showsWorking);
  await test.step("And the exchange stayed within its transfer limit", async () => {
    await responses.settled();
    expect(
      bytes(),
      "bytes for a Session to need input and work again, whole connection",
    ).toBeLessThan(exchangeLimit);
  });
});
