// GitHub's rate limit withholds the account at the adding commit of a
// profile that was later modified. The same commit supplies its credit
// and Take clock once the wait ends.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  askedSince,
  expectRecovered,
  openedWithYumaWithheld,
  waitedOut,
} from "../../dashboard/test-support/limitRecoveryCredit.ts";

test("a modified profile reads only the adding commit once its GitHub limit ends", async ({
  page,
  afterGitHubStops,
}) => {
  const { addingCommit, limitSeenAt, asked } = await openedWithYumaWithheld(
    page,
    afterGitHubStops,
    true,
  );
  await waitedOut(page, limitSeenAt);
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
