// An adding commit's account that fails temporarily recovers at an
// unchanged revision. Human credit and Take clock share one addition, and
// card, inspection, and roster update without reload. Page time is paused.

import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectPublishedRevision,
  expectSettledPage,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { serveCommitted } from "../../dashboard/test-support/committedFiles.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";
import {
  credit,
  detailHuman,
} from "../../dashboard/test-support/agentCredit.ts";
import {
  askedSince,
  creditedClockRecords,
  expectRecovered,
  isCommit,
} from "../../dashboard/test-support/limitRecoveryCredit.ts";
import { noConnection } from "../../dashboard/test-support/originAnswers.ts";
import { untilPageReadsAnswered } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  opened,
  justTaken,
  planPath,
  repository,
} from "../../dashboard/test-support/sliceClockRecords.ts";
import { missingClockHistory } from "../../dashboard/test-support/holdAuthenticatedReads.ts";
import { detailRecovery } from "../../dashboard/test-support/transientRecoveryPage.ts";

type Page = Parameters<typeof parts>[0];

// The fake provider refuses Yuma's adding commit until healed. The
// dashboard keeps the snapshot and schedules retrying its unknown credit
// and Take clock.
async function openWithYumaRefused(
  page: Page,
  afterGitHubStops: (cleanup: () => Promise<void>) => void,
  modified: boolean,
) {
  await pausePageClockAt(page, opened);
  let refuse = true;
  const { published, additionOf } = await creditedClockRecords(
    afterGitHubStops,
    modified,
  );
  const refused = isCommit(additionOf("Yuma"));
  const revision = serveCommitted(page, repository, published, (call) =>
    refuse && refused(call.request)
      ? Promise.resolve(noConnection)
      : published(call),
  );
  await missingClockHistory(page, revision, planPath("time-unread"));
  await page.goto("/");
  await expectSettledPage(page);
  await expectPublishedRevision(page, revision);
  const yumaCard = storyCard(parts(page).taken, justTaken);
  await expect(credit(yumaCard).humanGap).toHaveText("Human developer unknown");
  await expect(yumaCard).toContainText("Current slice time unavailable");
  await expect(await detailHuman(yumaCard)).toContainText(
    "Human developer unknown",
  );
  await expect(parts(page).problem).toContainText(detailRecovery);
  await untilPageReadsAnswered(page);
  return {
    heal: () => {
      refuse = false;
    },
    asked: githubFor(page).calls.length,
    addingCommit: additionOf("Yuma"),
  };
}

test("a refused profile addition recovers human credit and Take clock without reload", async ({
  page,
  afterGitHubStops,
}) => {
  const { heal, asked, addingCommit } = await openWithYumaRefused(
    page,
    afterGitHubStops,
    false,
  );
  heal();
  await page.clock.runFor(15_250);
  await untilPageReadsAnswered(page);
  await expectRecovered(
    page,
    "Human developer unknown: the commit that added this agent profile names no usable committer.",
  );
  expect(
    askedSince(page, asked)
      .filter((read) => read !== "ref main")
      .sort(),
  ).toEqual([`commit ${addingCommit}`]);
});

test("a modified profile recovers by asking GitHub only for its adding commit", async ({
  page,
  afterGitHubStops,
}) => {
  const { heal, asked, addingCommit } = await openWithYumaRefused(
    page,
    afterGitHubStops,
    true,
  );
  heal();
  await page.clock.runFor(15_250);
  await untilPageReadsAnswered(page);
  await expectRecovered(
    page,
    "Human developer unknown: no commit adding this agent profile was found in its recent published history.",
  );
  expect(
    askedSince(page, asked)
      .filter((read) => read !== "ref main")
      .sort(),
  ).toEqual([`commit ${addingCommit}`]);
});
