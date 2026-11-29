// Complete backlog membership precedes independent preparation, profile, and
// done groups. These journeys hold pinned Board requests in the built preview.
// The page builds its snapshot from the real published revision.
// Different release orders also exercise later human and clock publications.

import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { rosterParts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  heldFactGroups,
  preparing,
  preparer,
  type FactGroup,
} from "../../dashboard/test-support/publishedFactsArrival.ts";
import { afterTake } from "../../dashboard/test-support/sliceClockRecords.ts";
import {
  expectCanonicalFacts,
  expectStoryCardAssignments,
  expectDoneFacts,
} from "../../dashboard/test-support/publishedFactsAssertions.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  badge,
  progressSource,
  sliceBar,
  sliceProgress,
} from "../../dashboard/test-support/storyCardFacts.ts";
import { expectNoPlaceholderShown } from "../../dashboard/test-support/retainedFacts.ts";
import { releaseHeldFactGroupAnswers } from "../../dashboard/test-support/support/heldFactGroupAnswers.ts";
import { watchPageErrors } from "../../dashboard/test-support/pageErrors.ts";

test.afterEach(({ page }) => {
  releaseHeldFactGroupAnswers(page);
});

async function expectAssignments(
  page: Page,
  branchCard: Locator,
  queuedCard: Locator,
  revision: string,
) {
  await expectStoryCardAssignments(branchCard, queuedCard);
  const { opener, member, back, roster } = rosterParts(page);
  await opener("Akiho-chan").click();
  await expect(roster).toContainText(
    `profiles published at revision ${revision.slice(0, 7)}`,
  );
  await expect(member("Akiho-chan")).toContainText(afterTake);
  await expect(member("Akiho-chan")).toContainText("Taken");
  await expect(member("Akiho-chan")).toContainText(
    "Human developer: Fixture Committer",
  );
  await expect(member("Kirara-chan")).toContainText(preparing);
  await expect(member("Kirara-chan")).toContainText("Preparing");
  await expect(member("Kirara-chan")).toContainText(
    `Human developer: ${preparer}`,
  );
  await back.click();
}

for (const order of [
  ["profiles", "done", "preparation"],
  ["preparation", "done", "profiles"],
  ["done", "profiles", "preparation"],
  ["profiles", "preparation", "done"],
] as const) {
  test(`published facts accumulate as ${order.join(", then ")} answer`, async ({
    page,
    afterGitHubStops,
  }) => {
    const errors = watchPageErrors(page);
    const {
      branchCard,
      trunkCard,
      queuedCard,
      doneCard,
      problem,
      release,
      revision,
    } = await heldFactGroups(page, afterGitHubStops);
    const complete = new Set<FactGroup>();
    await expect(branchCard).toContainText("Reading preparation…");
    await expect(branchCard).toContainText("Reading agent profile…");
    await expect(doneCard).toHaveCount(0);

    for (const group of order) {
      await test.step(`${group} appears while other groups keep their own read state`, async () => {
        release(group);
        complete.add(group);
        if (complete.has("preparation")) {
          await expectCanonicalFacts(queuedCard, revision);
          await expect(badge(branchCard, "Slice planned")).toBeVisible();
        } else {
          await expect(branchCard).toContainText("Reading preparation…");
          await expect(queuedCard).toContainText("Reading preparation…");
        }
        if (complete.has("profiles")) {
          await expectAssignments(page, branchCard, queuedCard, revision);
        } else {
          await expect(branchCard).toContainText("Reading agent profile…");
          await expect(branchCard).not.toContainText("Owner not recorded");
          await expect(credit(queuedCard).preparing).toHaveCount(0);
        }
        if (complete.has("done")) {
          await expectDoneFacts(doneCard);
        } else {
          await expect(doneCard).toHaveCount(0);
        }
        if (complete.has("profiles") && complete.has("preparation")) {
          await expect(sliceProgress(branchCard)).toContainText(
            "0 of 2 slices recorded complete",
          );
          await expect(branchCard).toContainText(
            "From story branch; not in trunk.",
          );
          await expect(branchCard).toContainText(
            "Current slice started 7 min ago",
          );
          await expect(trunkCard).toContainText(
            "1 of 2 slices recorded complete",
          );
          await expect(trunkCard).toContainText(
            "Current slice started 5 min ago",
          );
        } else {
          for (const card of [branchCard, trunkCard]) {
            await expect(sliceProgress(card)).toContainText(
              "Reading plan slices…",
            );
            await expect(
              sliceBar(card, /slices recorded complete/),
            ).toHaveCount(0);
            await expect(card).not.toContainText("Current slice started");
            await expect(progressSource(card)).toHaveCount(0);
          }
        }
        await expect(problem).toHaveCount(0);
      });
    }
    await expectNoPlaceholderShown(page, [
      "Reading agent profile…",
      "Reading preparation…",
      "Reading current slice time…",
    ]);
    expect(errors).toEqual([]);
  });
}
