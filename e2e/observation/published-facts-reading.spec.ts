// Independent pinned Board fact groups enrich the built preview while a developer
// reads a still-present Taken story. The real column paging control and inspection open
// its detail; the focused pinned link stays visible after useful arrivals and
// an ordinary read gap, with natural reflow rather than fixed pixel offsets.

import type { Locator, Page } from "@playwright/test";
import {
  canonicalRecord,
  cardControls,
} from "../../dashboard/test-support/storyCardControls.ts";
import {
  expectView,
  rem,
  scrollYOf,
  showColumn,
  wheelTo,
} from "../../dashboard/test-support/boardPage.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import {
  badge,
  sliceProgress,
} from "../../dashboard/test-support/storyCardFacts.ts";
import { releaseHeldFactGroupAnswers } from "../../dashboard/test-support/support/heldFactGroupAnswers.ts";
import { watchPageErrors } from "../../dashboard/test-support/pageErrors.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  heldFactGroups,
  takenCanonicalPath,
} from "../../dashboard/test-support/publishedFactsArrival.ts";
import { expectDoneFacts } from "../../dashboard/test-support/publishedFactsAssertions.ts";
import { expectVisibleReadingFocus } from "../../dashboard/test-support/readingPlace.ts";
import { repository } from "../../dashboard/test-support/sliceClockRecords.ts";

test.afterEach(({ page }) => {
  releaseHeldFactGroupAnswers(page);
});

async function expectReadingPlace(
  page: Page,
  card: Locator,
  detail: Locator,
  link: Locator,
  revision: string,
) {
  await expectView(page, ["Taken", "Recently done"], ["Backlog 1 entry"]);
  await expect(cardControls(card).hideDetail).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(detail).toBeVisible();
  await expect(detail.locator(".record-identity")).toHaveText(
    "SEED-091#just-taken",
  );
  await expect(link).toHaveAttribute(
    "href",
    `https://github.com/${repository}/blob/${revision}/${takenCanonicalPath}#just-taken`,
  );
  await expectVisibleReadingFocus(page, link);
}

async function openReadingPlace(
  page: Page,
  afterGitHubStops: Parameters<typeof heldFactGroups>[1],
) {
  await page.setViewportSize({ width: 54 * rem, height: 500 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const held = await heldFactGroups(page, afterGitHubStops);
  const { trunkCard, doneCard } = held;
  await test.step("the reader pages and actually scrolls to a story while all groups are held", async () => {
    await expect(trunkCard).toContainText("Reading preparation…");
    await expect(trunkCard).toContainText("Reading agent profile…");
    await expect(doneCard).toHaveCount(0);
    await showColumn(page, "Recently done");
    await expectView(page, ["Taken", "Recently done"], ["Backlog 1 entry"]);
    const before = await scrollYOf(page);
    await cardControls(trunkCard).inspect.scrollIntoViewIfNeeded();
    await expect.poll(() => scrollYOf(page)).toBeGreaterThan(before);
  });
  await cardControls(trunkCard).inspect.click();
  const detail = trunkCard.getByRole("region", { name: /^Detail for / });
  const link = canonicalRecord(detail);
  await link.scrollIntoViewIfNeeded();
  await link.focus();
  await expectReadingPlace(page, trunkCard, detail, link, held.revision);
  return { ...held, detail, link };
}

for (const doneOutcome of ["success", "failure"] as const) {
  test(`arriving facts keep the scrolled inspection and focus, including done ${doneOutcome}`, async ({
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
      fail,
      detail,
      link,
      revision,
    } = await openReadingPlace(page, afterGitHubStops);

    await test.step("available assignments keep the chosen reading context while preparation and done remain held", async () => {
      release("profiles");
      await expect(credit(trunkCard).owner).toContainText(
        "Yuma-chan · Fixture Committer · Claude Code",
      );
      await expect(credit(branchCard).owner).toContainText("Akiho-chan");
      await expect(credit(queuedCard).preparing).toContainText("Kirara-chan");
      await expect(trunkCard).toContainText("Reading preparation…");
      await expect(doneCard).toHaveCount(0);
      await expectReadingPlace(page, trunkCard, detail, link, revision);
    });

    await test.step(`the independent done ${doneOutcome} leaves the same inspection, focus, and visible link`, async () => {
      if (doneOutcome === "success") {
        release("done");
        await expectDoneFacts(doneCard);
      } else {
        fail("done");
        await expect(parts(page).recentlyDone).toContainText(
          "Done stories could not be read.",
        );
        await expect(doneCard).toHaveCount(0);
      }
      await expect(trunkCard).toContainText("Yuma-chan");
      await expect(trunkCard).toContainText("Reading preparation…");
      await expectReadingPlace(page, trunkCard, detail, link, revision);
    });

    await test.step("preparation, dependent progress, and clocks enrich the open inspection without taking the reader back to the top", async () => {
      release("preparation");
      await expect(sliceProgress(trunkCard)).toContainText(
        "1 of 2 slices recorded complete",
      );
      await expect(detail).toContainText("Approach: Slice planned");
      await expect(detail).toContainText("1 of 2 slices recorded complete");
      await expect(trunkCard).toContainText("Current slice started 5 min ago");
      await expect(trunkCard).toContainText("Yuma-chan");
      if (doneOutcome === "success") {
        await expectDoneFacts(doneCard);
      } else {
        await expect(parts(page).recentlyDone).toContainText(
          "Done stories could not be read.",
        );
      }
      await expectReadingPlace(page, trunkCard, detail, link, revision);
      await expect(trunkCard).not.toContainText("Reading preparation…");
      await expect(problem).toHaveCount(0);
    });
    expect(errors).toEqual([]);
  });
}

test("arriving facts respect a reader who scrolls away while the inspected link keeps keyboard focus", async ({
  page,
  afterGitHubStops,
}) => {
  const errors = watchPageErrors(page);
  const { trunkCard, doneCard, release, link } = await openReadingPlace(
    page,
    afterGitHubStops,
  );
  // A real wheel movement returns to the top of the Board without changing focus.
  await wheelTo(page, 0);
  await expect(link).toBeFocused();
  await expect(link).not.toBeInViewport();
  const overviewControl = page.getByRole("button", {
    name: "Start session in Open Dough",
  });

  for (const group of ["preparation", "profiles", "done"] as const) {
    release(group);
    if (group === "preparation") {
      await expect(badge(trunkCard, "Slice planned")).toBeVisible();
    } else if (group === "profiles") {
      await expect(credit(trunkCard).owner).toContainText("Yuma-chan");
    } else {
      await expectDoneFacts(doneCard);
    }
    await expect(link).toBeFocused();
    await expect(link).not.toBeInViewport();
    await expect(overviewControl).toBeInViewport({ ratio: 1 });
    await expectView(page, ["Taken", "Recently done"], ["Backlog 1 entry"]);
    expect(await scrollYOf(page), "where the reader wheeled to").toBe(0);
  }
  expect(errors).toEqual([]);
});
