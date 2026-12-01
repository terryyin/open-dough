// A limited profile addition leaves its human unknown in the scan view, while
// its detail and the roster name the limit and its time, never a missing
// addition or an unnamed committer; another profile's credit stays shown, and
// the page asks nothing until the limit's time (../../dashboard/test-support/limitedReadingJourney.ts).

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
  rosterParts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  expectSteadyPace,
  passTimeUntilChecked,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { repository } from "../../dashboard/test-support/limitedReadingRecords.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  credit,
  detailHuman,
} from "../../dashboard/test-support/agentCredit.ts";
import {
  limiting,
  waitSeconds,
} from "../../dashboard/test-support/limitedReadingJourney.ts";
import {
  limitedUntil,
  noticedResumeTime,
} from "../../dashboard/test-support/limitNotice.ts";
import {
  creditedClockRecords,
  isCommit,
} from "../../dashboard/test-support/limitRecoveryCredit.ts";
import {
  opened as clockOpened,
  afterTake,
  justTaken,
  profilePath,
} from "../../dashboard/test-support/sliceClockRecords.ts";

test("limiting a profile's addition leaves its human unknown in the scan view, names the limit and its time in the detail and the roster, keeps another profile's credit, and asks nothing until then", async ({
  page,
  afterGitHubStops,
}) => {
  const creditedHuman = "Yuri Credited";
  const { published, additionOf } = await creditedClockRecords(
    afterGitHubStops,
    false,
  );
  const { revision: clockRevision } = published;
  await pausePageClockAt(page, clockOpened);
  const answers = limiting(page, published);
  serveCommitted(page, repository, published, answers.answer);
  const akihoAddition = isCommit(additionOf("Akiho"));
  // Yuma's account is read from GitHub before Akiho's is refused.
  answers.limit(akihoAddition, isCommit(additionOf("Yuma")));
  await page.goto("/");
  await expectSettledPage(page);
  const resumesAt = clockOpened.getTime() + waitSeconds * 1_000;
  const until = await limitedUntil(page, resumesAt);
  const akihoUnknown = `Human developer unknown. GitHub's rate limit withheld the commit that added ${profilePath("Akiho")} at ${clockRevision}. ${until}`;
  const { taken, problem } = parts(page);
  const akihoCard = storyCard(taken, afterTake);
  const yumaCard = storyCard(taken, justTaken);

  await test.step("the scan view says the human is unknown, the detail names the limit and its time, the Take clock is withheld by the limit, and another profile stays credited", async () => {
    await expect(credit(akihoCard).humanGap).toHaveText(
      "Human developer unknown",
    );
    await expect(akihoCard).toContainText(
      "Current slice time unavailable: GitHub's rate limit withheld",
    );
    await expect(await detailHuman(akihoCard)).toHaveText(akihoUnknown);
    await expect(await detailHuman(yumaCard)).toHaveText(
      `Human developer: ${creditedHuman}`,
    );
    await expect(page.locator("body")).not.toContainText(
      "no commit adding this agent profile was found",
    );
    await expect(page.locator("body")).not.toContainText(
      "names no usable committer",
    );
    await expect(problem).toHaveCount(1);
    expect(await noticedResumeTime(page)).toBe(resumesAt);
    expect(
      githubFor(page).calls.filter(({ request }) => akihoAddition(request)),
    ).toHaveLength(1);
  });

  await test.step("the roster names the same limit and time for that human, and keeps the other credit", async () => {
    const { member, opener, back } = rosterParts(page);
    await opener("Akiho-chan").click();
    await expect(credit(member("Akiho-chan")).human).toHaveText(akihoUnknown);
    await expect(credit(member("Yuma-chan")).human).toHaveText(
      `Human developer: ${creditedHuman}`,
    );
    expect(await noticedResumeTime(page)).toBe(resumesAt);
    await back.click();
    await expect(akihoCard).toBeVisible();
  });

  await test.step("And a scheduled check answers without a GitHub request", async () => {
    const before = githubFor(page).calls.length;
    expectSteadyPace(await passTimeUntilChecked(page));
    expect(githubFor(page).calls.slice(before)).toEqual([]);
  });
});
