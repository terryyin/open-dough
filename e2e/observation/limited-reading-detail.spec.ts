// A page whose allocation lookup meets GitHub's rate limit keeps the snapshot,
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
  observedRead,
  planClocksAnswered,
  publishedLimitedAllocations,
} from "../../dashboard/test-support/limitedAllocations.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";

test("limiting a detail read keeps the snapshot, labels what the limit withheld, says once when reading resumes, and asks nothing until then", async ({
  page,
  afterGitHubStops,
}) => {
  const { published, titles, kept, withheld, planPaths } =
    await publishedLimitedAllocations(afterGitHubStops);
  const [refused, skipped] = withheld;
  const { revision } = published;
  const { answers, other } = await openedBeside(page, opened, published);
  answers.limit(refused.matches, kept.matches);
  const firstTake = await holdAuthenticatedReadsWhere(
    page,
    refused.readsTake,
    [],
  );
  const laterTake = await holdAuthenticatedReadsWhere(
    page,
    skipped.readsTake,
    [],
  );
  const clocks = planClocksAnswered(page, revision, planPaths);
  const firstRefusal = observedRead(page, refused.readsTake);
  try {
    await page.goto("/");
    await clocks;
    firstTake.release();
    expect((await firstRefusal).status()).toBe(502);
  } finally {
    firstTake.release();
    laterTake.release();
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
    for (const { title, path } of withheld) {
      await expect(storyCard(taken, title)).toContainText(
        `Current slice time unavailable: GitHub's rate limit withheld the commit that added ${path} at ${revision}. ${until}`,
      );
    }
    await expect(storyCard(taken, kept.title)).toContainText(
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
    expect(asked.filter(refused.matches)).toHaveLength(1);
    expect(asked.some(skipped.matches)).toBe(false);
  });

  await whileTheLimitStands(page, other, resumesAt, answers.refusedAt());
});

test("a limit naming a time already passed waits as one naming none: the page says reading resumes a minute later and asks GitHub for the withheld detail once", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  // GitHub refuses the addition with `Retry-After: 0`, and never lifts
  // the refusal.
  const { published, titles, kept, withheld, planPaths } =
    await publishedLimitedAllocations(afterGitHubStops);
  const [refused, beside] = withheld;
  const answers = limiting(page, published, 0);
  serveCommitted(page, repository, published, answers.answer);
  answers.limit(refused.matches, kept.matches, beside.matches);
  const firstTake = await holdAuthenticatedReadsWhere(
    page,
    refused.readsTake,
    [],
  );
  const clocks = planClocksAnswered(page, published.revision, planPaths);
  try {
    await page.goto("/");
    await clocks;
  } finally {
    firstTake.release();
  }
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
  expect(asked.filter(refused.matches)).toHaveLength(1);
});
