// Two tabs waiting out one rate limit recover together once it ends. Both
// already show the snapshot beside the withheld detail: the second tab opens
// with the first, before the 429 cooldown can skip its membership read.
// Once the wait ends, each withheld record is read once; nothing already
// read is asked again.

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  shortRevision,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { limiting } from "../../dashboard/test-support/limitedReadingJourney.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { untilReported } from "../../dashboard/test-support/support/directedWait.ts";
import {
  opened,
  repository,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import {
  observedRead,
  planClocksAnswered,
  publishedLimitedAllocations,
  takenAt,
} from "../../dashboard/test-support/limitedAllocations.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";

test("two tabs recover together once the wait ends, each question reaching GitHub once", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const github = githubFor(page);
  const { published, titles, kept, withheld, planPaths } =
    await publishedLimitedAllocations(afterGitHubStops);
  const { revision } = published;
  const answers = limiting(page, published, 2);
  serveCommitted(page, repository, published, answers.answer);
  const [primary, secondary] = withheld;
  answers.limit(primary.matches, kept.matches);
  const other = await page.context().newPage();
  const tabs = [page, other];
  const firstTake = await holdAuthenticatedReadsWhere(
    page,
    primary.readsTake,
    [],
  );
  const laterTakes = await Promise.all([
    holdAuthenticatedReadsWhere(page, secondary.readsTake, []),
    holdAuthenticatedReadsWhere(
      other,
      (query) => withheld.some(({ readsTake }) => readsTake(query)),
      [],
    ),
  ]);
  const clocks = Promise.all(
    tabs.map((tab) => planClocksAnswered(tab, revision, planPaths)),
  );
  const refusedDetail = observedRead(page, primary.readsTake);
  try {
    await Promise.all(tabs.map((tab) => tab.goto("/")));
    await clocks;
    firstTake.release();
    const refused = await refusedDetail;
    expect(refused.status()).toBe(502);
    expect(await refused.json()).toMatchObject({
      error: `GitHub limited the rate of the local GitHub CLI's requests (HTTP 429) while reading the commit that added ${primary.path} at ${revision}. GitHub asked to wait 2 seconds before asking again.`,
      retryAfterSeconds: 2,
    });
  } finally {
    firstTake.release();
    for (const held of laterTakes) held.release();
  }
  for (const tab of tabs) await expectSettledPage(tab, titles);
  await expect(parts(other).readRevision).toContainText(
    shortRevision(revision),
  );
  const limitSeenAt = answers.lift();
  const asked = github.calls.length;

  await test.step("once the wait ends, both tabs settle, the problem clears, and the withheld detail is read", async () => {
    await untilReported(limitSeenAt, 2);
    // Page time is the browser's, shared by both tabs.
    await page.clock.runFor(2_500);
    for (const tab of tabs) {
      await expectSettledPage(tab, titles);
      await expect(parts(tab).problem).toHaveCount(0);
      await expect(parts(tab).readRevision).toContainText(
        shortRevision(revision),
      );
      for (const { title, human } of withheld) {
        const card = storyCard(parts(tab).taken, title);
        await expect(card.locator("time")).toHaveAttribute(
          "datetime",
          takenAt.toISOString(),
        );
        await expect(credit(card).humanName).toHaveText(human);
      }
    }
  });

  await test.step("GitHub was asked each withheld record once, and nothing already read", () => {
    expect(
      readsBesideChecks(github.calls.slice(asked))
        .filter((read) => read !== "ref main")
        .sort(),
    ).toEqual(withheld.map(({ sha }) => `commit ${sha}`).sort());
  });
});
