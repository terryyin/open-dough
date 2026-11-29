// A page held back by a rate limit keeps the snapshot it
// shows, says once when reading resumes, and asks nothing until then
// (../../dashboard/test-support/limitedReadingJourney.ts).

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { passTimeUntilAsked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  isCheck,
  untilPageRequestsAnswered,
  whileNotingChecks,
} from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  limiting,
  openedBeside,
  waitSeconds,
  whileTheLimitStands,
} from "../../dashboard/test-support/limitedReadingJourney.ts";
import {
  failedAt,
  noticedResumeTime,
} from "../../dashboard/test-support/limitNotice.ts";
import {
  files,
  opened,
  repository,
  titles,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { expectEarlierSnapshotKept } from "../../dashboard/test-support/transientRecoveryPage.ts";
import {
  admittedRateLimitProfile,
  readRateLimitProfile,
} from "./rateLimitAllocation.ts";

test("a standing REST limit holds back checks, keeps the snapshot, and says once when reading resumes", async ({
  page,
  dashboard,
}) => {
  const { other } = await openedBeside(page, opened, publishes({ files }));
  await page.goto("/");
  await expectSettledPage(page, titles);
  const allocation = await admittedRateLimitProfile(dashboard);
  const answers = limiting(page, allocation.published);
  serveCommitted(
    page,
    allocation.source.repository,
    allocation.published,
    answers.answer,
  );
  answers.limit(allocation.matches);
  const limited = await readRateLimitProfile(page, {
    source: allocation.source.id,
    query: allocation.query,
  });
  expect(limited.status()).toBe(502);
  expect(await limited.json()).toMatchObject({
    error: expect.stringContaining(
      `the commit that added ${allocation.path} at ${allocation.published.revision}`,
    ),
    retryAfterSeconds: waitSeconds,
  });
  const otherChecks = await whileNotingChecks(other, async (askedAfter) => {
    const answer = page.waitForResponse((response) => isCheck(response.url()));
    await passTimeUntilAsked(page);
    const check = await answer;
    expect(check.status()).toBe(502);
    await untilPageRequestsAnswered(other);
    const { retryAfterSeconds } = (await check.json()) as {
      retryAfterSeconds: number;
    };
    return { asked: await askedAfter(), retryAfterSeconds };
  });
  expect(otherChecks.asked).toEqual([]);
  const { problem } = parts(page);

  await expect(problem).toContainText(
    `GitHub limited the rate of the local GitHub CLI's requests, so main of ${repository} was not asked of GitHub.`,
  );
  await expect(problem).toContainText("Automatic checks resume then.");
  const resumesAt =
    (await failedAt(page)) + otherChecks.retryAfterSeconds * 1_000;
  expect(await noticedResumeTime(page)).toBe(resumesAt);
  await expect(problem).toHaveCount(1);
  await expectSettledPage(page, titles);
  // Standing limit / failed check: status names no revision; the alert keeps
  // the earlier retrieval time and Board membership proves the snapshot.
  await expectEarlierSnapshotKept(page, opened.toISOString());

  await whileTheLimitStands(page, other, resumesAt, answers.refusedAt());
});
