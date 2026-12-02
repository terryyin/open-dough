import { queuedReadyRepository } from "../../Distribution/tests/support/queued-repository.mjs";
import { expect } from "../../dashboard/test-support/dashboardTest.ts";
import { publishCommittedOrigin } from "../../dashboard/test-support/committedOrigin.ts";
import { parts } from "../../dashboard/test-support/dashboardPage.ts";
import {
  consumer,
  test,
  twoDependencies,
} from "../../dashboard/test-support/storyDependencyFixture.ts";
import { openUntilRead } from "../../dashboard/test-support/pageRequestNotes.ts";
import {
  expectNoSidewaysScrollAndWholeText,
  tapWhereShown,
} from "../../dashboard/test-support/pageLayout.ts";
import {
  reason,
  condition,
  decision,
} from "../../dashboard/test-support/storyDependencyFixture.ts";
import {
  dependencyList,
  dependencySummary,
} from "../../dashboard/test-support/storyReference.ts";
import {
  canonicalRecord,
  storyHideDetail,
  storyCard,
  storyInspect,
  storyStart,
} from "../../dashboard/test-support/storyCardControls.ts";

// Story A waits on Story B and needs a decision about Story C, and is not
// ready for an unrelated reason.
test.use({
  hasTouch: true,
  originRepository: queuedReadyRepository()
    .withRevision(
      "dependencies",
      twoDependencies({
        assessment: "not-ready",
        reasons: ["Unrelated consumer design decision remains."],
      }),
    )
    .please(),
});

test("touch inspection reads dependency, readiness and Start limitations without hovering", async ({
  page,
  origin,
  dashboard,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const revision = (await origin.originGit("rev-parse", "main")).trim();
  await publishCommittedOrigin(page, {
    repoDir: origin.project,
    revision,
    repository: "terryyin/open-dough",
  });
  await openUntilRead(page);
  const card = storyCard(parts(page).backlog, consumer.title);
  const execution = await storyStart(card, "execution");
  await expect(execution).toBeDisabled();
  // The selected story's row Start shows no caption without hovering.
  await expect(
    parts(page).dashboardActions.getByText("Not assessed as ready", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(card.locator(".dependency-start-reason")).toContainText(
    "2 blocking dependencies",
  );
  const summary = dependencySummary(card);
  await summary.scrollIntoViewIfNeeded();
  await tapWhereShown(summary);
  const dependencies = dependencyList(card);
  for (const explanation of [reason, condition, decision]) {
    const text = dependencies.getByText(explanation, { exact: false }).first();
    await text.scrollIntoViewIfNeeded();
    await expect(text).toBeInViewport({ ratio: 1 });
  }
  const inspect = await storyInspect(card);
  await inspect.scrollIntoViewIfNeeded();
  await tapWhereShown(inspect);
  const detail = card.getByRole("region", { name: "Detail for Story A" });
  const readiness = detail.getByText(
    "Unrelated consumer design decision remains.",
    { exact: false },
  );
  await readiness.scrollIntoViewIfNeeded();
  await expect(readiness).toBeInViewport({ ratio: 1 });
  await expect(canonicalRecord(detail)).toHaveAttribute(
    "href",
    `https://github.com/terryyin/open-dough/blob/${revision}/.planning/seeds/A.md#a`,
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(dependencies).toBeVisible();
  await expect(detail).toBeVisible();
  await expectNoSidewaysScrollAndWholeText(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const hide = await storyHideDetail(card);
  await hide.scrollIntoViewIfNeeded();
  await tapWhereShown(hide);
  await expect(await storyInspect(card)).toBeFocused();
  await expect(dependencies).toBeVisible();
  const refine = await storyStart(card, "refinement");
  await refine.scrollIntoViewIfNeeded();
  await tapWhereShown(refine);
  const dialog = page.getByRole("dialog", {
    name: "Start refinement in Claude Code",
  });
  await expect(dialog).toBeVisible();
  await tapWhereShown(
    dialog.getByRole("button", { name: "Cancel", exact: true }),
  );
  await expect(dialog).toHaveCount(0);
  await expect(refine).toBeFocused();
  expect(dashboard.claudeLaunchCalls()).toEqual([]);
});
