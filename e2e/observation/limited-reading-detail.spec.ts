// A page whose plan history meets GitHub's rate limit keeps the snapshot,
// revision, and retrieval time it shows, labels what the limit withheld one
// way, naming what was withheld and the time the limit ends, says once when
// reading resumes, and asks nothing until then (../../dashboard/test-support/limitedReadingJourney.ts).

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  shortRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  limiting,
  openedBeside,
  waitSeconds,
  whileTheLimitStands,
} from "../../dashboard/test-support/limitedReadingJourney.ts";
import {
  expectSameResumeTime,
  limitedUntil,
  noticedResumeTime,
} from "../../dashboard/test-support/limitNotice.ts";
import { untilPageRequestsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  opened,
  repository,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import {
  isPlanTime,
  keptPlan,
  publishedPlanTimes,
  withheldPlans,
} from "../../dashboard/test-support/limitedPlanTimes.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";

const [refused, skipped] = withheldPlans;
const isRefused = isPlanTime(refused.path);

test("limiting a detail read keeps the snapshot, labels what the limit withheld, says once when reading resumes, and asks nothing until then", async ({
  page,
}) => {
  const { published, titles } = publishedPlanTimes();
  const { revision } = published;
  const { answers, other } = await openedBeside(page, opened, published);
  answers.limit(isRefused, isPlanTime(keptPlan.path));
  const laterPlanTime = await holdAuthenticatedReadsWhere(
    page,
    (query) =>
      query.get("path") === skipped.path && query.get("committed") === "last",
    [],
  );
  const firstRefusal = page.waitForResponse((response) => {
    const query = new URL(response.url()).searchParams;
    return (
      query.get("path") === refused.path && query.get("committed") === "last"
    );
  });
  try {
    await page.goto("/");
    expect((await firstRefusal).status()).toBe(502);
  } finally {
    laterPlanTime.release();
  }
  await expectSettledPage(page, titles);
  const resumesAt = opened.getTime() + waitSeconds * 1_000;
  const until = await limitedUntil(page, resumesAt);
  const { taken, problem, status, readRevision } = parts(page);

  await test.step("the snapshot stays with its revision and retrieval time, each withheld detail is labeled one way with what was withheld and the limit's time, and one notice says when reading resumes", async () => {
    await expect(readRevision).toContainText(shortRevision(revision));
    await expect(parts(page).retrievedAt).toHaveAttribute(
      "datetime",
      opened.toISOString(),
    );
    await expect(status).toContainText(
      `Published work read at revision ${shortRevision(revision)}`,
    );
    for (const { title, path } of withheldPlans) {
      await expect(storyCard(taken, title)).toContainText(
        `Current slice time unavailable: GitHub's rate limit withheld the last commit of ${path} at ${revision}. ${until}`,
      );
    }
    await expect(storyCard(taken, keptPlan.title)).toContainText(
      "Current slice started 5 min ago",
    );
    for (const text of await taken.getByRole("article").allTextContents()) {
      expect(text).not.toMatch(/\d+ seconds/);
    }
    await expect(page.getByText(/could not be read for/)).toHaveCount(0);
    await expect(problem).toHaveCount(1);
    await expect(problem).toContainText(
      "Detail the limit withheld is labeled where it is shown; this page reads it then, or when it is next seen.",
    );
    expect(await noticedResumeTime(page)).toBe(resumesAt);
    const asked = githubFor(page).calls.map(({ request }) => request);
    expect(asked.filter(isRefused)).toHaveLength(1);
    expect(asked.some(isPlanTime(skipped.path))).toBe(false);
  });

  await whileTheLimitStands(page, other, resumesAt, answers.refusedAt());
});

test("a limit naming a time already passed waits as one naming none: the page says reading resumes a minute later and asks GitHub for the withheld detail once", async ({
  page,
}) => {
  await pausePageClockAt(page, opened);
  // GitHub refuses the plan times with `Retry-After: 0`, and never lifts
  // the refusal.
  const { published, titles } = publishedPlanTimes();
  const answers = limiting(page, published, 0);
  serveCommitted(page, repository, published, answers.answer);
  answers.limit(isRefused, isPlanTime(keptPlan.path), isPlanTime(skipped.path));
  await page.goto("/");
  await expectSettledPage(page, titles);
  // The process's own first wait, 60 seconds from the page's opening time.
  await expectSameResumeTime(
    page,
    opened.getTime() + 60_000,
    answers.refusedAt(),
  );

  // A few seconds of real time pass with page time standing still.
  await new Promise((resolve) => setTimeout(resolve, 3_000));
  await untilPageRequestsAnswered(page);
  const asked = githubFor(page).calls.map(({ request }) => request);
  expect(asked.filter(isRefused)).toHaveLength(1);
});
