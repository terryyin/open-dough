import {
  expect,
  githubFor,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import { expectPublishedRevision } from "../../dashboard/test-support/dashboardPage.ts";
import { boardConfirmedAt } from "../../dashboard/test-support/boardConfirmationPage.ts";
import {
  isRevisionStream,
  streamServerEnv,
  untilStreamingAt,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  branchPlanChange,
  openedSettled,
  sevenDoneOnBranch,
} from "../../dashboard/test-support/branchRefreshJourney.ts";
import { sliceBar } from "../../dashboard/test-support/storyCardFacts.ts";
import { opened } from "../../dashboard/test-support/branchProgressRecords.ts";
import { rateLimitedAnswer } from "../../dashboard/test-support/originAnswers.ts";
import { test as ownerClockTest } from "../../dashboard/test-support/support/ownerClockTest.ts";
import {
  admittedRateLimitProfile,
  requestRateLimitedProfile,
} from "./rateLimitAllocation.ts";

test.use({
  preholdRevisionStreamSlots: false,
  extraEnv: async ({ extraEnv }, use) => {
    await use({ ...extraEnv, ...streamServerEnv });
  },
});

ownerClockTest(
  "the Board follows its trunk and watched branch during a GitHub wait",
  async ({ page, dashboard, afterGitHubStops, owner }) => {
    const branch = "story/example";
    const retryAfterSeconds = 120;
    const { origin, progress, streams } =
      await test.step("Given the Board is streaming a published revision with a watched story branch", async () => {
        const streams: string[] = [];
        page.on("request", (request) => {
          if (isRevisionStream(request.url())) streams.push(request.url());
        });
        return {
          ...(await openedSettled(page, afterGitHubStops, {
            advances: [
              {
                name: "moved",
                parent: branch,
                facts: branchPlanChange(sevenDoneOnBranch, opened),
              },
              { name: "later", parent: "trunk" },
            ],
            whenOpening: (revision) => untilStreamingAt(page, revision),
          })),
          streams,
        };
      });
    const allocation =
      await test.step("And an account lookup can reach GitHub through the shared owner", () =>
        admittedRateLimitProfile(dashboard));
    const refusal =
      await test.step("When that lookup starts a two-minute GitHub wait", () =>
        requestRateLimitedProfile(
          dashboard,
          allocation,
          rateLimitedAnswer(429, { "Retry-After": String(retryAfterSeconds) }),
        ));
    const before = githubFor(page).calls.length;
    await test.step("Then the GitHub owner holds lookups and the existing stream still confirms the Board", async () => {
      expect(JSON.parse(refusal.body)).toMatchObject({ retryAfterSeconds });
      const confirmedAt = await boardConfirmedAt(page);
      await expect.poll(() => boardConfirmedAt(page)).not.toBe(confirmedAt);
    });
    await test.step("And the wait started without reopening the stream", () => {
      expect(streams).toHaveLength(1);
    });
    await test.step("When trunk advances", () => {
      origin.moveTrunk(origin.at("later"));
    });
    await test.step("Then the Board shows the new trunk on the existing stream", async () => {
      await expectPublishedRevision(page, origin.at("later").revision);
      await expect(
        sliceBar(progress, "6 of 8 slices recorded complete"),
      ).toBeVisible();
      expect(streams).toHaveLength(1);
    });
    await test.step("When only the watched branch advances after the new trunk is shown", () => {
      origin.moveBranch(branch, origin.at("moved"));
    });
    await test.step("Then the Board shows the moved head's progress on the same stream", async () => {
      await expect(
        sliceBar(progress, "7 of 8 slices recorded complete"),
      ).toBeVisible();
      await expectPublishedRevision(page, origin.at("later").revision);
      expect(streams).toHaveLength(1);
    });
    await test.step("And the update sent no requests to GitHub during the hold", () => {
      expect(githubFor(page).calls.slice(before)).toEqual([]);
      expect(owner.standingOwnerPid()).toBe(owner.ownerPid);
    });
  },
);
