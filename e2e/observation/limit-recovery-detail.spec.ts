// A page whose detail GitHub's rate limit withheld reads it on its own once
// the wait ends, beside the snapshot it keeps showing. Hidden across the
// wait, it asks nothing until it is seen again. Only the withheld allocations and
// an independent provider failure are retried.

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
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { holdAuthenticatedReadsWhere } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import { detailRecovery } from "../../dashboard/test-support/transientRecoveryPage.ts";
import {
  checksAskedWhilePassing,
  setPageVisibility,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import { limiting } from "../../dashboard/test-support/limitedReadingJourney.ts";
import { readsBesideChecks } from "../../dashboard/test-support/originObservation.ts";
import { noConnection } from "../../dashboard/test-support/originAnswers.ts";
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
  unavailableStory,
} from "../../dashboard/test-support/limitedAllocations.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";

test("withheld detail is read on its own once the wait ends on a visible page, beside the snapshot it keeps, while a gap another failure left stays", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  const { published, titles, planPaths, kept, withheld, takeOf } =
    await publishedLimitedAllocations(afterGitHubStops, {
      besideUnavailable: true,
    });
  const { revision } = published;
  const unavailable = takeOf(unavailableStory);
  const answers = limiting(
    page,
    (call) =>
      unavailable.matches(call.request)
        ? Promise.resolve(noConnection)
        : published(call),
    2,
  );
  serveCommitted(page, repository, published, answers.answer);
  answers.limit(
    (request) => withheld.some(({ matches }) => matches(request)),
    kept.matches,
  );
  const heldTakes = await holdAuthenticatedReadsWhere(
    page,
    (query) => withheld.some(({ readsTake }) => readsTake(query)),
    [],
  );
  const clocks = planClocksAnswered(page, revision, planPaths);
  const unavailableResponse = observedRead(page, unavailable.readsTake);
  try {
    await page.goto("/");
    const [, unreachable] = await Promise.all([clocks, unavailableResponse]);
    expect(unreachable.status()).toBe(502);
  } finally {
    heldTakes.release();
  }
  await expectSettledPage(page, titles);
  const limitSeenAt = answers.lift();
  const { taken, problem, readRevision } = parts(page);
  const unreachableCard = storyCard(taken, unavailable.title);
  const unreachableGap = `The local GitHub CLI could not reach GitHub while reading the commit that added ${unavailable.path} at ${revision}.`;
  for (const { path, title } of withheld)
    await expect(storyCard(taken, title)).toContainText(
      `GitHub's rate limit withheld the commit that added ${path} at ${revision}.`,
    );
  await expect(unreachableCard).toContainText(unreachableGap);
  await expect(problem).toContainText(
    "Detail the limit withheld is labeled where it is shown; this page reads it then, or when it is next seen.",
  );
  const github = githubFor(page);
  const asked = github.calls.length;

  await test.step("hidden across the wait, the page asks nothing as page time passes", async () => {
    await setPageVisibility(page, "hidden");
    await untilReported(limitSeenAt, 2);
    expect(await checksAskedWhilePassing(page, 2_500)).toBe(0);
    expect(github.calls.slice(asked)).toEqual([]);
  });

  await test.step("seen again, it reads what the limit withheld beside the snapshot it shows, and the limit notice clears", async () => {
    await setPageVisibility(page, "visible");
    await page.clock.runFor(1);
    await expectSettledPage(page, titles);
    await expect(readRevision).toContainText(shortRevision(revision));
    for (const { title, human } of withheld) {
      const card = storyCard(taken, title);
      await expect(card.locator("time")).toHaveAttribute(
        "datetime",
        takenAt.toISOString(),
      );
      await expect(credit(card).humanName).toHaveText(human);
    }
    await expect(page.locator("body")).not.toContainText(
      "GitHub's rate limit withheld",
    );
    // The unreachable lookup stays an eligible gap and schedules its own
    // project-local recovery beside the healed detail.
    await expect(problem).toContainText(detailRecovery);
    await expect(unreachableCard).toContainText(unreachableGap);
  });

  await test.step("GitHub was asked only for the withheld allocations and the lookup that stays a gap", async () => {
    expect(
      readsBesideChecks(github.calls.slice(asked))
        .filter((read) => read !== "ref main")
        .sort(),
    ).toEqual(
      [...withheld, unavailable].map(({ sha }) => `commit ${sha}`).sort(),
    );
    await expect(unreachableCard).toContainText(unreachableGap);
  });
});
