// What a phone reads of automatic CI follow-up with no receipt journey: in
// Recently done, the card of a landing the machine keeps with an accepted
// rerun request (../../dashboard/test-support/support/ciFollowUpPageLanding.ts), as the page's
// collecting dashboard saves what the provider's repeat becomes.
import {
  expect,
  test,
} from "../../dashboard/test-support/support/preparationPage.ts";
import { recheckingLandedCi } from "../../dashboard/test-support/support/landedCiHistory.ts";
import { keepRepeatLandingForPage } from "../../dashboard/test-support/support/ciFollowUpPageLanding.ts";
import { startingFromKeptStory } from "../../dashboard/test-support/support/keptPublishedStory.ts";
import {
  rerunRuns,
  savedRepeatRequest,
} from "../../dashboard/test-support/support/ciFollowUpSavedRequests.ts";
import { expectNoSidewaysScrollIn } from "../../dashboard/test-support/pageLayout.ts";
import {
  isRevisionStream,
  streamServerEnv,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import { ciFollowUpEndpoint } from "../../dashboard/src/ciFollowUp.ts";
import { ConnectionMark } from "../observation/connectionMark.ts";
import {
  ciFollowUpWarning,
  expectWholeOnPhone,
  followUpLink,
  shownCiFollowUpCard,
} from "../../dashboard/test-support/support/ciFollowUpReadingPage.ts";

test.use({
  extraEnv: { ...recheckingLandedCi, ...streamServerEnv },
  preholdRevisionStreamSlots: false,
  viewport: { width: 390, height: 844 },
});
// The case whose origin starts from the kept published story.
const keptStoryTest = test.extend(startingFromKeptStory);

keptStoryTest(
  "a kept accepted request reads its repeat in progress under the provisional rule, then at 106 seconds a red textual Done warning with the 105 second original and 100 second average on a phone",
  async ({ page, dashboard, origin, github }) => {
    // Story A, published as completed, whose run 71 first passed in 105 s
    // against five prior builds of 100 s each, its rerun request accepted; the
    // provider answers for that run over the page's own reads of the
    // repository.
    const kept = await keepRepeatLandingForPage(page, origin, github, {
      stage: "accepted request",
      run: 71,
      seconds: 105,
      averageSeconds: 100,
    });
    const saved = () => savedRepeatRequest(dashboard, 71)?.outcome;
    kept.provider(71).setRepeat({ status: "queued" });
    await expect.poll(() => saved()?.kind, "progress saved").toBe("progress");
    const followUpReads: string[] = [];
    const streams: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (isRevisionStream(url)) streams.push(url);
      if (new URL(url).pathname === ciFollowUpEndpoint) followUpReads.push(url);
    });
    await page.goto(dashboard.baseURL);
    const card = await shownCiFollowUpCard(page, "Story A");
    await expect(card, "progress card").toContainText("CI rerun in progress");
    await expect(card, "provisional rule").toContainText(
      "Provisional rule: repeat once at or above 5%",
    );
    await expect.poll(() => streams.length).toBe(1);
    await new ConnectionMark(page).shows("connected");
    const openedReads = followUpReads.length;
    kept.provider(71).setRepeat({ seconds: 106 });
    // The pass that reads the finished repeat settles the request.
    await expect.poll(() => saved()?.settled, "repeat saved").toBe(true);
    await expect(card, "slow card").toContainText("Possible CI slowdown");
    const warning = ciFollowUpWarning(card);
    await expect(warning, "red warning").toHaveCSS("color", "rgb(220, 38, 38)");
    await expect(warning, "original").toContainText("Original 1 min 45 s");
    await expect(warning, "repeat").toContainText("Repeat 1 min 46 s");
    await expect(warning, "saved average").toContainText(
      "Saved average 1 min 40 s",
    );
    await expect(warning, "caution").toContainText(
      "does not prove a regression or its cause",
    );
    await expect(card, "Done").toContainText("Done");
    await expect(followUpLink(card)).toBeVisible();
    await expectWholeOnPhone(warning, "warning");
    await expectNoSidewaysScrollIn(page, card);
    expect(rerunRuns(github), "no rerun request").toEqual([]);
    expect(followUpReads).toHaveLength(openedReads);
    expect(streams).toHaveLength(1);
  },
);
