// A page whose revision check was held back, with nothing of its
// snapshot withheld, makes its next check once the wait ends, as it does
// after any failed check, and reads nothing else: a record established as
// missing stays a gap and is not asked again beside check recovery. An
// eligible transient unread detail would schedule project-local recovery
// instead and exclude checks while it stands (./transient-recovery-lifecycle.spec.ts).

import {
  expect,
  githubFor,
  pausePageClockAt,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  shortRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { passTimeUntilChecked } from "../../dashboard/test-support/autoRefreshJourney.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { test } from "../../dashboard/test-support/support/ownerClockTest.ts";
import {
  filesBesideUnreachable,
  opened,
  repository,
  titlesBesideUnreachable,
  unreachableSeed,
  unreachableGap,
  unreachableTitle,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { rateLimitedAnswer } from "../../dashboard/test-support/originAnswers.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  admittedRateLimitProfile,
  requestRateLimitedProfile,
} from "./rateLimitAllocation.ts";

test("after a limited check, with nothing withheld, the page makes its next check once the wait ends and reads nothing else", async ({
  page,
  dashboard,
  owner,
}) => {
  await pausePageClockAt(page, opened);
  // This missing record stays a gap until reload and cannot arm transient
  // recovery that would block revision checks.
  const files = Object.fromEntries(
    Object.entries(filesBesideUnreachable).filter(
      ([path]) => path !== unreachableSeed,
    ),
  );
  const published = publishes({ files });
  const { revision } = published;
  const github = githubFor(page);
  serveCommitted(page, repository, published, published);
  await page.goto("/");
  await expectSettledPage(page, titlesBesideUnreachable);
  const { backlog, problem, readRevision } = parts(page);
  const unreachableCard = storyCard(backlog, unreachableTitle);
  await expect(unreachableCard).toContainText(unreachableGap);
  const allocation = await admittedRateLimitProfile(dashboard);
  const limited = await requestRateLimitedProfile(
    page,
    allocation,
    rateLimitedAnswer(429, { "Retry-After": "2" }),
  );
  expect(limited.status()).toBe(502);
  expect(await limited.json()).toMatchObject({
    error: expect.stringContaining(
      `the commit that added ${allocation.path} at ${allocation.published.revision}`,
    ),
    retryAfterSeconds: 2,
  });
  await passTimeUntilChecked(page, 502);
  await expect(problem).toContainText("Automatic checks resume then.");
  const asked = github.calls.length;

  owner.advanceOwnerClock(2_000);
  await passTimeUntilChecked(page);
  await expectSettledPage(page, titlesBesideUnreachable);
  await expect(problem).toHaveCount(0);
  await expect(readRevision).toContainText(shortRevision(revision));
  await expect(parts(page).retrievedAt).toHaveAttribute(
    "datetime",
    opened.toISOString(),
  );
  await expect(unreachableCard).toContainText(unreachableGap);
  expect(readsBesideChecks(github.calls.slice(asked))).toEqual([]);
});
