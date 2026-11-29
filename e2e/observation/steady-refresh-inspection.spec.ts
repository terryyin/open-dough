// While the dashboard reads a new revision, an open story inspection keeps its
// purpose and focus, and each assignment it already shows keeps its agent,
// its credited human, and its portrait on the card and in the agent roster,
// until that revision answers for them. Hold its pinned canonical or profile
// request to observe the reading phase. The page reads the real publications
// and their profile histories, then decides what to show.

import type { Page } from "@playwright/test";
import {
  expect,
  githubFor,
  pausePageClockAt,
  test,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectMembership,
  expectSettledPage,
  parts,
  rosterParts,
} from "../../dashboard/test-support/dashboardPage.ts";
import { publishCommittedFileHistory } from "../../dashboard/test-support/committedFiles.ts";
import { avatarHost } from "../../dashboard/test-support/agentAttributionRecords.ts";
import { inspectedDetail } from "../../dashboard/test-support/storyCardControls.ts";
import { credit } from "../../dashboard/test-support/agentCredit.ts";
import { expectNoPlaceholderShown } from "../../dashboard/test-support/retainedFacts.ts";
import {
  openSettledAtA,
  passTimeUntilChecked,
  queueStory,
} from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  expectRefreshReadHeld,
  holdRefreshRead,
  holdRefreshRecord,
  releaseRefreshReads,
} from "../../dashboard/test-support/refreshReadHolds.ts";
import { titlesOfB } from "../../dashboard/test-support/refreshJourney.ts";
import {
  agents,
  creditHistory,
  creditDetails,
  creditMoves,
  human,
  opened,
  repository,
  titleOf,
} from "../../dashboard/test-support/assignmentCreditRecords.ts";

test.afterEach(({ page }) => {
  releaseRefreshReads(page);
});

const syncRecord = ".planning/seeds/SEED-008-sync.md";

// Every Taken card's owner line.
const cardCredits = (page: Page) =>
  Promise.all(
    agents.map((agent) =>
      credit(
        parts(page).taken.getByRole("article", { name: titleOf(agent) }),
      ).owner.innerText(),
    ),
  );

// Every Taken card's owner line and every roster member's credit, the roster
// opened from the first card's portrait.
async function credits(page: Page) {
  const { member, opener, roster, back } = rosterParts(page);
  const cards = await cardCredits(page);
  await opener(`${agents[0]}-chan`).click();
  await expect(roster).toBeVisible();
  const members = await Promise.all(
    agents.map((agent) => member(`${agent}-chan`).innerText()),
  );
  await back.click();
  return { cards, members };
}

test("assignments keep their agents, credited humans, and portraits on cards and the roster while a new revision is read", async ({
  page,
  afterGitHubStops,
}) => {
  await pausePageClockAt(page, opened);
  githubFor(page).serveAvatars(avatarHost);
  const origin = await publishCommittedFileHistory(page, creditHistory, {
    repository,
    trunk: "A",
    details: creditDetails,
    afterGitHubStops,
  });
  const { toB } = creditMoves(origin);
  await page.goto("/");
  await expectSettledPage(page);
  const { taken } = parts(page);
  await expect(credit(credit(taken).line).humanName).toHaveText(
    agents.map(() => human),
  );
  const before = await credits(page);
  const portraits = await credit(taken).portrait.count();

  const profiles = await holdRefreshRead(
    page,
    toB.at.revision,
    (query) => query.get("agents") === "profiles",
  );
  origin.moveTrunk(toB.at, toB.by);
  await passTimeUntilChecked(page);

  await test.step("while B's profiles read is held, every credit and portrait stays as shown", async () => {
    await expectRefreshReadHeld(page, toB.at.revision, profiles);
    expect(await cardCredits(page)).toEqual(before.cards);
    expect(await credits(page)).toEqual(before);
    await expectNoPlaceholderShown(page, [
      "Reading human developer…",
      "Reading agent profile…",
    ]);
    await expect(credit(taken).portrait).toHaveCount(portraits);
  });

  await test.step("once B answers, the same credits show", async () => {
    profiles.release();
    await expectSettledPage(page);
    expect(await credits(page)).toEqual(before);
  });
});

test("an inspection open at A keeps its purpose while B is read", async ({
  page,
  afterGitHubStops,
}) => {
  const origin = await openSettledAtA(page, afterGitHubStops);
  const { B: revisionB } = origin.revisions;
  const queueCard = parts(page).board.getByRole("article", {
    name: queueStory,
  });
  const detail = await inspectedDetail(queueCard);
  await expect(detail).toContainText(`${queueStory}, as published at A.`);
  const toggle = queueCard.getByRole("button", { name: "Hide detail" });
  await toggle.focus();
  const held = await holdRefreshRecord(page, revisionB, syncRecord);
  origin.advanceTo("B");
  await passTimeUntilChecked(page);

  await test.step("while B's record is held, the inspection keeps A's purpose and focus", async () => {
    await expectMembership(page, titlesOfB);
    await expectRefreshReadHeld(page, revisionB, held);
    await expect(detail).toContainText(`${queueStory}, as published at A.`);
    await expect(detail).not.toContainText("Reading purpose…");
    await expect(toggle).toBeFocused();
  });

  await test.step("B's answer replaces the purpose in place", async () => {
    held.release();
    await expect(detail).toContainText(`${queueStory}, as published at B.`);
    await expectSettledPage(page, titlesOfB);
    await expect(toggle).toBeFocused();
  });
});
