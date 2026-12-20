// What the Board costs the browser's connection while it still does its work.
// Each byte limit stands beside the delivery it pays for.

import type { Locator } from "@playwright/test";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import { pausePageClockAt } from "../../dashboard/test-support/dashboardTest.ts";
import {
  openUntilRead,
  reloadUntilRead,
} from "../../dashboard/test-support/pageRequestNotes.ts";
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
import { countBrowserTraffic, watchResponses } from "./browserTraffic.ts";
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
