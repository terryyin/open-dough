// What a journey expects of the dashboard page as a whole: its board once
// the published work is read, a settled page, a whole snapshot, a read
// problem. The page's parts (./dashboardParts.ts, ./sessionEntryParts.ts) are
// found through here too.

import { expect, type Locator, type Page } from "@playwright/test";
import { parts, shortRevision } from "./dashboardParts.ts";
import { expectProjectChoice } from "./projectChoice.ts";
import {
  untilPageReadsAnswered,
  untilPublishedWorkRead,
} from "./pageRequestNotes.ts";
import {
  expectMembershipAfterReadFailure,
  type StoryMembership,
} from "./pageRequestNoting.ts";

export * from "./dashboardParts.ts";
export * from "./sessionEntryParts.ts";
export * from "./projectChoice.ts";
export type { StoryMembership } from "./pageRequestNoting.ts";
export { expectSnapshotButtons } from "./snapshotButtons.ts";
export { messages } from "./messagesPage.ts";
export { visitDashboardBackupSettings } from "./support/systemSettingsPage.ts";

export async function expectPublishedRevision(page: Page, revision: string) {
  await expect(parts(page).readRevision).toContainText(shortRevision(revision));
}

// Waits until no read of the published work is on its way, then tells
// whether the page says that read failed with nothing read and that it reads
// no more on its own: the line a failure shows only with no work, no
// transient recovery due, and no rate limit standing
// (../src/PublishedReadFailure.tsx). Looked at once, not waited for: a page
// that does not say so is checked as any other.
async function readAndNothingMoreWillBeRead(page: Page): Promise<boolean> {
  await untilPublishedWorkRead(page);
  return (
    (await parts(page)
      .problem.filter({ hasText: "Reload the page to read again." })
      .count()) > 0
  );
}

const nothingMoreWillBeRead =
  "the page says the published work could not be read and it reads no more on its own";

const titlesIn = (column: Locator) =>
  column.locator("[data-story-card] > fieldset > h3");

// The story titles currently shown, with the first complete match as the cue.
export async function expectShownMembership(
  page: Page,
  titles: StoryMembership,
) {
  const { taken, backlog } = parts(page);
  await expect(titlesIn(taken)).toHaveText(titles.taken);
  await expect(titlesIn(backlog)).toHaveText(titles.backlog);
}

// The published story titles in each column, excluding standalone sessions,
// once no read of the published work is on its way: the titles then wait on
// the page showing what it read, however long GitHub took to answer. When
// the page says that read failed for good, nothing can still bring a title,
// so what the Board shows is compared at once.
export async function expectMembership(page: Page, titles: StoryMembership) {
  if (await readAndNothingMoreWillBeRead(page)) {
    const { taken, backlog } = parts(page);
    expectMembershipAfterReadFailure(
      {
        taken: await titlesIn(taken).allTextContents(),
        backlog: await titlesIn(backlog).allTextContents(),
      },
      titles,
    );
    return;
  }
  await expectShownMembership(page, titles);
}

// A first card in the board, once no read of the published work is on its
// way; looked for at once when the page says that read failed for good.
async function expectFirstCard(page: Page) {
  const cards = parts(page).board.getByRole("article");
  if (await readAndNothingMoreWillBeRead(page)) {
    expect(await cards.count(), nothingMoreWillBeRead).toBeGreaterThan(0);
    return;
  }
  await expect(cards.first()).toBeVisible();
}

// The page once every shown card's preparation facts are read, and every
// read it sent the local boundary besides its revision checks is answered:
// a detail no card shows as reading, such as the agent profiles and project
// setting file of a project with no Taken entry, has then reached GitHub
// too. Cards come first: until the Board shows them -- these titles, or else
// a first card -- no card says it is still reading, as just after a reload,
// so that absence alone settles nothing. Then the reads: once they are
// answered, a card still reading its preparation is one the page has yet to
// show as read, or one that reads again in its own time, so `timeout` bounds
// only that; the reads a later reading sent are awaited after it.
export async function expectSettledPage(
  page: Page,
  membership?: StoryMembership,
  { timeout }: { readonly timeout?: number } = {},
) {
  if (membership === undefined) {
    await expectFirstCard(page);
  } else {
    await expectMembership(page, membership);
  }
  await untilPageReadsAnswered(page);
  await expect(page.getByText("Reading preparation…")).toHaveCount(0, {
    ...(timeout !== undefined && { timeout }),
  });
  await untilPageReadsAnswered(page);
}

// Every Taken card, once the agent profiles beside the backlog are read, says
// no owner is recorded -- the project publishes none -- and none says the
// profiles could not be read.
export async function expectOwnersNotRecorded(page: Page) {
  const cards = parts(page).taken.getByRole("article");
  await expect(cards.filter({ hasText: "Owner not recorded" })).toHaveCount(
    await cards.count(),
  );
  await expect(page.getByText("Agent profiles could not be read.")).toHaveCount(
    0,
  );
}

// Everything the page shows about one revision, observed together. Source
// links are read in the story detail the journey has opened.
export async function expectWholeSnapshot(
  page: Page,
  shown: {
    readonly revision: string;
    readonly titles: StoryMembership;
    readonly retrievedAt?: Date;
  },
  otherRevisions: string[],
) {
  const { board, readRevision, retrievedAt } = parts(page);
  await expectMembership(page, shown.titles);
  // Successful reads announce the short revision; failure and in-flight
  // moments name none there, so Board detail links prove the shown snapshot.
  if (
    (await readRevision.textContent())?.includes(
      "Published work read at revision",
    )
  ) {
    await expect(readRevision).toContainText(shortRevision(shown.revision));
  }
  if (shown.retrievedAt) {
    await expect(retrievedAt).toHaveAttribute(
      "datetime",
      shown.retrievedAt.toISOString(),
    );
  }
  const detail = board.getByRole("region", { name: /^Detail for / });
  await expect(detail).toHaveCount(1);
  await expect(
    detail.locator(`a[href*="/blob/${shown.revision}/"]`).first(),
  ).toBeVisible();
  for (const other of otherRevisions) {
    await expect(page.locator("body")).not.toContainText(other);
    await expect(page.locator("body")).not.toContainText(shortRevision(other));
    await expect(board.locator(`a[href*="${other}"]`)).toHaveCount(0);
  }
}

// Buttons that appear only with a usable published snapshot. The banner's
// Sessions, Messages and System settings and the Dashboard actions Recent
// stories and Start session need no published read.
export const snapshotDependentControls = (page: Page) =>
  page
    .getByRole("button")
    .and(page.locator(":not([aria-label='Sessions'])"))
    .and(page.locator(":not([aria-label='Messages'])"))
    .and(page.locator(":not([aria-label^='Recent stories'])"))
    .and(page.locator(":not([aria-label='System settings'])"))
    .filter({ hasNotText: /^Start session$/ });

// A failed read with no earlier snapshot shows the problem, recovery, and
// nothing only a snapshot could say. The project selector still names the
// selected project. Look once no published-work read is on its way.
export async function expectProblemAndNoSnapshot(
  page: Page,
  problemText: string,
  recovery = "Reload the page to read again.",
  projectLabel = "Open Dough",
) {
  const { board, problem } = parts(page);
  await untilPublishedWorkRead(page);
  await expect(problem).toContainText("Published work could not be read");
  await expect(problem).toContainText(problemText);
  await expect(problem).toContainText(
    "No published work is shown, because none has been read.",
  );
  await expect(problem).toContainText(recovery);
  await expect(snapshotDependentControls(page)).toHaveCount(0);
  await expect(parts(page).reading).toHaveCount(0);
  await expect(board).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.getByText(/\d+ entr(y|ies)/)).toHaveCount(0);
  await expect(page.getByText(/entries are recorded/)).toHaveCount(0);
  await expect(page.getByText("Near-future direction")).toHaveCount(0);
  await expectProjectChoice(page, projectLabel);
}

// Expand through the actual control before claiming direction is readable.
export async function openDirection(page: Page) {
  await parts(page).directionToggle.click();
  await expect(parts(page).directionText).toBeVisible();
}

const laidOut = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("not laid out");
  return box;
};

// The opened direction reads beneath everything on the project actions row,
// from the row's left edge to its right edge, while the row's own parts stay
// where they were before it opened.
export async function expectDirectionOpensAcrossRow(page: Page) {
  const { directionToggle, directionText, projectActions } = parts(page);
  const rowParts = [
    directionToggle,
    projectActions.locator(".project-actions-end"),
  ];
  const closed = await Promise.all(rowParts.map(laidOut));
  await openDirection(page);
  const opened = await Promise.all(rowParts.map(laidOut));
  expect(opened).toEqual(closed);
  const [panel, across] = await Promise.all([
    laidOut(directionText),
    laidOut(projectActions),
  ]);
  expect(Math.abs(panel.x - across.x)).toBeLessThan(1);
  expect(Math.abs(panel.width - across.width)).toBeLessThan(1);
  for (const part of opened)
    expect(panel.y).toBeGreaterThanOrEqual(part.y + part.height);
}
