// An admitted investigation that was never queued is shown in Taken from the
// admission commit the production startup CLI accepted (admittedWork.ts); the
// fake GitHub serves that commit's Git bytes, and the local read boundary, the
// shared readers, and the page decide everything shown.

import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  parts,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  admitInvestigation,
  admitted,
  publishAdmission,
  stillQueued,
  type Admission,
} from "../../dashboard/test-support/admittedWork.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { storyInspect } from "../../dashboard/test-support/storyCardControls.ts";

let admission: Admission;
const cleanups: Array<() => Promise<void>> = [];
// Admitting runs the production commands against Git.
test.beforeAll(async () => {
  admission = await admitInvestigation((cleanup) => cleanups.push(cleanup));
});
test.afterAll(async () => {
  for (const cleanup of cleanups) await cleanup();
});

test("an admitted investigation that was never queued shows its purpose, owner, and unselected preparation in Taken", async ({
  page,
}) => {
  await publishAdmission(page, admission);
  await page.goto("/");
  await expectMembership(page, {
    taken: [admitted.title],
    backlog: [stillQueued.title],
  });
  const card = parts(page).taken.getByRole("article", {
    name: admitted.title,
  });
  await expect(credit(card).agent).toHaveText("Yui-chan");
  await expect(card.getByText("Refined", { exact: true })).toBeVisible();
  await expect(
    card.getByText("Ready for execution", { exact: true }),
  ).toHaveCount(0);
  // The assignment's records, preparation facts, and purpose are detail.
  await (await storyInspect(card)).click();
  const detail = card.getByRole("region", {
    name: `Detail for ${admitted.title}`,
  });
  await expect(detail).toContainText(
    "Yui-chan · Story Branch Mode · Claude Code · claude-opus-5-5",
  );
  await expect(detail).toContainText(
    `Branch context: ${admitted.branch} (story branch work; not on trunk)`,
  );
  await expect(detail).toContainText("Approach: Unselected");
  await expect(detail).toContainText("Assessment: Absent");
  await expect(detail).toContainText(admitted.purpose);
});
