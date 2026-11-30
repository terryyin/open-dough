// The adding commit answers again after the GitHub limit without a reload.
// Its human credit and Take clock update on the unchanged trunk revision.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  askedSince,
  expectRecovered,
  openedWithYumaWithheld,
  waitedOut,
} from "../../dashboard/test-support/limitRecoveryCredit.ts";

test("a limited profile addition is read once the wait ends, crediting its human and Take clock without a reload", async ({
  page,
  afterGitHubStops,
}) => {
  const { addingCommit, limitSeenAt, asked } = await openedWithYumaWithheld(
    page,
    afterGitHubStops,
    false,
  );
  await waitedOut(page, limitSeenAt);
  await expectRecovered(
    page,
    "Human developer unknown: the commit that added this agent profile names no usable committer.",
  );
  // Unrelated empty/missing plan history stays terminal; recovery asks only
  // the adding commit.
  expect(
    askedSince(page, asked)
      .filter((read) => read !== "ref main")
      .sort(),
  ).toEqual([`commit ${addingCommit}`]);
});
