// What the Board costs the browser's connection while it still does its work.
// Each byte limit stands beside the delivery it pays for.

import type { Locator } from "@playwright/test";
import { checkIntervalMs } from "../../dashboard/src/revisionCheckSchedule.ts";
import { passPageMs } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import { holdLaterTrunkTransfers } from "../../dashboard/test-support/laterTrunkTransfers.ts";
import {
  openUntilRead,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { streamServerEnv } from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  selectStory,
  storyCard,
} from "../../dashboard/test-support/storyCardControls.ts";
import { expectSelected } from "../../dashboard/test-support/storyCardSelection.ts";
import { expect } from "../../dashboard/test-support/support/pageTest.ts";
import {
  publishOrigin,
  test as base,
  titleA,
} from "../../dashboard/test-support/support/unreadReportPage.ts";
import {
  countBrowserTraffic,
  watchResponses,
  watchStreamMessages,
} from "./browserTraffic.ts";
import { ConnectionMark } from "./connectionMark.ts";

// The page opens the Dashboard through the counting port.
const test = base.extend<{
  traffic: Awaited<ReturnType<typeof countBrowserTraffic>>;
}>({
  traffic: async ({ dashboard }, use) => {
    const traffic = await countBrowserTraffic(dashboard.baseURL);
    await use(traffic);
    await traffic.close();
  },
  baseURL: async ({ traffic }, use) => {
    await use(traffic.baseURL);
  },
});

// Fifteen unchanged runs moved 438,607 to 438,853 bytes for the opening and
// 438,593 to 438,961 for the reload: request interception turns the browser
// cache off, so the reload fetches the scripts again and is no warm visit.
// About 31 kB of headroom leaves room for ordinary page growth and is far less
// than fetching either main script (133 and 207 kB) once more.
const visitLimit = 470_000;
// The reload's 15 data reads took 8,276 to 8,278 bytes in those runs. A
// repeated one would be lost in the limit above, so they have their own. Its
// 0.9 kB of headroom is less than repeating the largest read (1.2 kB).
const repeatReadsLimit = 9_200;

// Seven unchanged runs of the quiet minute each moved exactly 4,844 bytes: four
// confirmations, four reads of the automatic start messages (633 bytes each)
// and one of the sessions (784). The 0.6 kB of headroom leaves room for longer
// headers and is less than one more of either read.
const idleLimit = 5_400;
const quietMinuteConfirmations = 60_000 / checkIntervalMs;

test.use({
  projectFolders: ["open-dough"],
  preholdRevisionStreamSlots: false,
  extraEnv: streamServerEnv,
});

async function readAndSelect(card: Locator) {
  await expect(card).toBeVisible();
  await selectStory(card);
  await expectSelected(card, true);
}

async function untilConfirmed(
  delivered: () => Record<string, number>,
  count: number,
) {
  await expect
    .poll(() => delivered()["unchanged"], {
      message: "unchanged confirmations delivered to the idle Board",
    })
    .toBe(count);
}

test("opening and reloading the Board each give a selectable card within their transfer limits", async ({
  page,
  origin,
  traffic,
}) => {
  const card = storyCard(parts(page).backlog, titleA);
  // The first stream message connects the mark, which then fetches its
  // animation. That belongs to the visit that opened the stream.
  const connection = new ConnectionMark(page);

  const responses =
    await test.step("Given a published Board with page polling paused", async () => {
      await publishOrigin(page, origin);
      await pausePageClockAt(page, new Date());
      return watchResponses(page);
    });

  const visitBytes = await test.step("When I open the Board", async () => {
    const bytes = traffic.startWindow();
    await openUntilRead(page);
    return bytes;
  });
  await test.step("Then I can read and select its card", () =>
    readAndSelect(card));
  await test.step("And the Board is connected to its updates", () =>
    connection.shows("connected"));
  await test.step("And the visit stays within its transfer limit", async () => {
    await responses.settled();
    expect(
      visitBytes(),
      "bytes to open the Board, whole connection",
    ).toBeLessThan(visitLimit);
  });

  const repeat = await test.step("When I reload the Board", async () => {
    const windows = {
      bytes: traffic.startWindow(),
      dataReadBytes: responses.startWindow(),
    };
    await reloadUntilRead(page);
    return windows;
  });
  await test.step("Then I can read and select its card again", () =>
    readAndSelect(card));
  await test.step("And the Board is connected to its updates again", () =>
    connection.shows("connected"));
  await test.step("And the repeat stays within its transfer limits", async () => {
    await responses.settled();
    expect(
      await repeat.dataReadBytes(),
      "bytes of data reads to reload the Board",
    ).toBeLessThan(repeatReadsLimit);
    expect(
      repeat.bytes(),
      "bytes to reload the Board, whole connection",
    ).toBeLessThan(visitLimit);
  });
});

test("a quiet minute on an unchanged Board confirms it is current within its transfer limit", async ({
  page,
  origin,
  dashboard,
  traffic,
}) => {
  const card = storyCard(parts(page).backlog, titleA);
  const connection = new ConnectionMark(page);

  const { responses, messages } =
    await test.step("Given a published Board with page polling paused", async () => {
      const revision = await publishOrigin(page, origin);
      await pausePageClockAt(page, new Date());
      return {
        responses: watchResponses(page),
        messages: await watchStreamMessages(page, revision),
      };
    });
  await test.step("And I have it open and connected", async () => {
    await openUntilRead(page);
    await expect(card).toBeVisible();
    await connection.shows("connected");
  });
  // The server asks origin before each confirmation. Holding those asks lets
  // one confirmation out at a time, so none arrives uncounted.
  const originChecks =
    await test.step("And its next confirmation waits for origin", async () => {
      const held = holdLaterTrunkTransfers(dashboard.home, defaultRepository);
      await held.untilHeld();
      return held;
    });
  await test.step("And its opening reads have settled", () =>
    responses.settled());

  const idle =
    await test.step("When a minute passes with a confirmation at each check", async () => {
      const bytes = traffic.startWindow();
      const delivered = messages.startWindow();
      for (let count = 1; count <= quietMinuteConfirmations; count += 1) {
        await passPageMs(page, checkIntervalMs);
        await originChecks.letNextThrough();
        await untilConfirmed(delivered, count);
        await responses.settled();
      }
      return { bytes: bytes(), messages: delivered() };
    });

  await test.step("Then only those confirmations came over the stream", () => {
    expect(idle.messages).toEqual({ unchanged: quietMinuteConfirmations });
  });
  await test.step("And the Board is still connected and shows its card", async () => {
    await connection.shows("connected");
    await expect(parts(page).problem).toHaveCount(0);
    await expect(card).toBeVisible();
  });
  await test.step("And the minute stayed within its transfer limit", () => {
    expect(
      idle.bytes,
      "bytes for a quiet minute on the Board, whole connection",
    ).toBeLessThan(idleLimit);
  });
});
