// At an unchanged revision, eligible unanswered detail recovers on its own
// while successfully shown facts stay useful: temporary and terminal gaps can
// coexist; only eligible questions are asked again; each healed fact clears
// its own gap without reload. The built page answers against real Git except
// for the failures returned to its exact pinned requests. Page time is paused.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderStorySection } from "../../Distribution/tests/support/published-seed.mjs";
import { renderEntry } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-document.mjs";
import { checksAskedWhilePassing } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  expect,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectPublishedRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import {
  filesBesideUnreachable,
  opened,
  plannedTitle,
  repository,
  titlesBesideUnreachable,
  unreachableGap,
  unreachableSeed,
  unreachableTitle,
  withheldSeed,
  withheldTitle,
} from "../../dashboard/test-support/limitedReadingRecords.ts";
import {
  holdRefreshRecord,
  releaseRefreshReads,
} from "../../dashboard/test-support/refreshReadHolds.ts";
import { observeRefreshRecordRequests } from "../../dashboard/test-support/refreshRecordRequests.ts";
import { releaseHeldFactGroupAnswers } from "../../dashboard/test-support/support/heldFactGroupAnswers.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  expectCanonicalFacts,
  expectStoryCardAssignments,
  expectDoneFacts,
} from "../../dashboard/test-support/publishedFactsAssertions.ts";
import {
  heldFactGroups,
  takenCanonicalPath,
} from "../../dashboard/test-support/publishedFactsArrival.ts";
import { publishes } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import { preparationFacts } from "../../dashboard/test-support/storyCardFacts.ts";
import { detailRecovery } from "../../dashboard/test-support/transientRecoveryPage.ts";

test.afterEach(({ page }) => {
  releaseRefreshReads(page);
  releaseHeldFactGroupAnswers(page);
});

const preparationGap =
  "The canonical record could not be read for preparation facts.";
const terminalSeed = ".planning/seeds/SEED-264-terminal.md";
const terminalTitle = "A story whose record is missing";
const terminalStory = makeMe.aBacklogEntry
  .with({
    identity: "SEED-264#terminal",
    href: "seeds/SEED-264-terminal.md#terminal",
    title: terminalTitle,
  })
  .please();

async function expectDetailRecoveryNotice(
  page: Parameters<typeof parts>[0],
): Promise<void> {
  await expect(
    parts(page).problem.locator("p", { hasText: detailRecovery }),
  ).toHaveCount(1);
}

test("eligible preparation recovers beside kept facts, and a terminal missing seed is not asked again", async ({
  page,
}) => {
  await pausePageClockAt(page, opened);
  const terminalFiles = {
    ...filesBesideUnreachable,
    [".planning/PRODUCT-BACKLOG.md"]: `${filesBesideUnreachable[".planning/PRODUCT-BACKLOG.md"]}${renderEntry(terminalStory)}
`,
    [terminalSeed]: `# Terminal

${renderStorySection(terminalStory, {
  goal: "Missing at this pin; recovery of another gap must not loop it.",
})}`,
  };
  const records = observeRefreshRecordRequests(page);
  const published = publishes({ files: terminalFiles });
  const revision = serveCommitted(page, repository, published, published);
  const withheld = await holdRefreshRecord(page, revision, withheldSeed);
  const unreachable = await holdRefreshRecord(page, revision, unreachableSeed);
  const terminal = await holdRefreshRecord(page, revision, terminalSeed);
  for (const read of [withheld, unreachable]) {
    read.failWith(
      {
        error: "The local authenticated read could not be reached.",
        recovery: "transient",
      },
      { persistent: true },
    );
  }
  terminal.failWith(
    { error: "The published record is missing." },
    { persistent: true },
  );
  await page.goto("/");
  const { backlog, problem } = parts(page);
  await expectSettledPage(page, {
    ...titlesBesideUnreachable,
    backlog: [...titlesBesideUnreachable.backlog, terminalTitle],
  });
  const withheldCard = storyCard(backlog, withheldTitle);
  const plannedCard = storyCard(backlog, plannedTitle);
  const unreachableCard = storyCard(backlog, unreachableTitle);
  const terminalCard = storyCard(backlog, terminalTitle);
  await expect(preparationFacts(withheldCard)).toHaveText(unreachableGap);
  await expect(unreachableCard).toContainText(unreachableGap);
  await expect(terminalCard).toContainText(unreachableGap);
  await expect(plannedCard).toBeVisible();
  await expect(plannedCard).not.toContainText("Reading preparation…");
  await expectPublishedRevision(page, revision);
  await expect(problem).toContainText(detailRecovery);
  await untilPageReadsAnswered(page);
  await expectDetailRecoveryNotice(page);

  const asked = records.mark();
  await test.step("successful facts stay shown while recovery waits", async () => {
    await expect(plannedCard).toBeVisible();
    await expect(withheldCard).not.toContainText("Reading preparation…");
    await expectPublishedRevision(page, revision);
  });

  await test.step("due recovery heals the temporary seed, keeps the terminal gap, and does not re-ask the terminal path", async () => {
    withheld.release();
    await page.clock.runFor(15_250);
    await untilPageReadsAnswered(page);
    await expect(preparationFacts(withheldCard)).toHaveText("Not recorded");
    await expect(terminalCard).toContainText(unreachableGap);
    await expect(unreachableCard).toContainText(unreachableGap);
    await expect(plannedCard).toBeVisible();
    const recovered = records.since(asked);
    expect(recovered).toContain(`${withheldSeed}?revision=${revision}`);
    expect(recovered.filter((read) => read.includes(terminalSeed))).toEqual([]);
    // Unreachable remains eligible: recovery notice stays on the next backoff.
    await expectDetailRecoveryNotice(page);
  });

  await test.step("the remaining eligible gap waits the next backoff step before another ask", async () => {
    const before = records.mark();
    await page.clock.runFor(29_000);
    expect(
      records.since(before).filter((read) => read.includes(unreachableSeed)),
    ).toEqual([]);
    await page.clock.runFor(1_250);
    await untilPageReadsAnswered(page);
    expect(
      records.since(before).some((read) => read.includes(unreachableSeed)),
    ).toBe(true);
    await expect(unreachableCard).toContainText(unreachableGap);
    await expect(terminalCard).toContainText(unreachableGap);
  });
});

test("a detail still unread at the wait bound recovers on its own at the same revision while assignments stay shown", async ({
  page,
  afterGitHubStops,
}) => {
  const records = observeRefreshRecordRequests(page);
  const { branchCard, queuedCard, doneCard, problem, release, revision } =
    await heldFactGroups(page, afterGitHubStops);
  release("profiles");
  release("done");
  await expectStoryCardAssignments(branchCard, queuedCard);
  await expectDoneFacts(doneCard);
  await expect(branchCard).toContainText("Reading preparation…");

  await page.clock.runFor(30_000);
  await expect(problem).toContainText(
    "GitHub did not answer within 30 seconds, so the read was given up.",
  );
  await expect(preparationFacts(branchCard)).toHaveText(preparationGap);
  await expectStoryCardAssignments(branchCard, queuedCard);
  await expectDoneFacts(doneCard);
  await expect(problem).toContainText(detailRecovery);
  const from = records.mark();

  await test.step("unchanged checks do not run while recovery is pending", async () => {
    expect(await checksAskedWhilePassing(page, 14_000)).toBe(0);
    expect(records.since(from)).toEqual([]);
  });

  await test.step("preparation answers on the due recovery without reload", async () => {
    release("preparation");
    await page.clock.runFor(1_250);
    await untilPageReadsAnswered(page);
    await expect(branchCard).not.toContainText(preparationGap);
    await expectCanonicalFacts(queuedCard, revision);
    await expectStoryCardAssignments(branchCard, queuedCard);
    await expectDoneFacts(doneCard);
    await expect(problem).toHaveCount(0);
    expect(records.since(from)).toContain(
      `${takenCanonicalPath}?revision=${revision}`,
    );
  });
});
