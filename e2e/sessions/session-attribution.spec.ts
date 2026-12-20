import { entryTerminalControl } from "../../dashboard/test-support/terminalScreenPage.ts";
import { sessionAction } from "../../dashboard/test-support/support/sessionEntryDisclosure.ts";
import {
  historicalCreditReads,
  profileListingsAt,
} from "../../dashboard/test-support/support/historicalCreditReads.ts";
import { openSessionAttributionBoard } from "../../dashboard/test-support/support/sessionAttributionFixture.ts";
import { expect, test } from "../../dashboard/test-support/dashboardTest.ts";
import {
  sessionEntryShowing,
  parts,
  expectSessionReads,
  workingByCardBorder,
} from "../../dashboard/test-support/dashboardPage.ts";
import {
  publishPreparingJourney,
  storyA,
  storyC,
} from "../../dashboard/test-support/preparingJourney.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { hostName } from "../../dashboard/src/sessionCapabilities.ts";
import { storyCard } from "../../dashboard/test-support/storyCardControls.ts";

test.use({ projectFolders: ["open-dough"] });

// Each worker publishes the preparation history the board reads.
test.beforeAll(async () => {
  await publishPreparingJourney();
});

test("a retained session keeps its own listing facts after release and a later preparation, and reads no historical credit", async ({
  page,
  dashboard,
  afterGitHubStops,
}) => {
  const {
    journey,
    reused,
    unreadableRevision,
    authenticatedReads,
    show,
    sessionId,
    card,
    original,
    duplicate,
  } = await openSessionAttributionBoard(page, dashboard, afterGitHubStops);
  await expect(credit(credit(card).preparing).line).toHaveText(
    `${journey.preparers.refining} · Integration Checkout · Claude Code · claude-opus-5-5`,
  );
  await expect(original.locator(".session-entry-host")).toHaveCount(0);
  await expect(original.locator(".session-entry-model")).toHaveText(
    "Model: Fable (requested)",
  );
  expect(
    profileListingsAt(authenticatedReads, journey.announced).length,
  ).toBeGreaterThan(0);

  await expect(duplicate).toContainText("Ready for slice planning");
  await expect(duplicate.locator(".session-entry-host")).toHaveCount(0);
  await expect(duplicate.locator(".session-entry-model")).toHaveCount(0);
  await expect(
    duplicate.getByRole("button", { name: "Mark as read" }),
  ).toBeVisible();
  await expect(await entryTerminalControl(duplicate)).toBeVisible();
  await expect(await sessionAction(duplicate, "Mark as done")).toBeVisible();

  await show(journey.refinedLanded);
  await expect(duplicate.locator(".session-entry-host")).toBeVisible();
  await expect(duplicate.locator(".session-entry-model")).toHaveText(
    "Model: claude-opus-5-5 (requested)",
  );
  await expect(original.locator(".session-entry-model")).toHaveText(
    "Model: Fable (requested)",
  );
  await expectSessionReads(original, workingByCardBorder);
  await expect(await entryTerminalControl(original)).toBeVisible();
  await expect(credit(card).activity).toHaveCount(0);
  await show(journey.planningAnnounced);
  await expect(credit(card).preparing).toContainText(
    journey.preparers.planning,
  );
  await expect(original).not.toContainText(journey.preparers.planning);
  await show(reused);
  await expect(
    credit(storyCard(parts(page).backlog, storyA)).line.filter({
      hasText: journey.preparers.refining,
    }),
  ).toHaveText(
    `${journey.preparers.refining} · Later Allocator · ${hostName("cursor")} · later-model`,
  );
  const originalAfterReuse = sessionEntryShowing(
    storyCard(parts(page).backlog, storyC),
    sessionId,
  );
  await expect(originalAfterReuse).toBeVisible();
  await expect(originalAfterReuse).not.toContainText("Later Allocator");
  // Ongoing entries name no credit, so no saved allocation is ever read.
  expect(
    historicalCreditReads(authenticatedReads, journey.refiningAllocation),
  ).toEqual([]);
  expect(historicalCreditReads(authenticatedReads, unreadableRevision)).toEqual(
    [],
  );
});
