// Session history in Review changes with no story selected
// (../src/SessionHistory.tsx): its entry beside the test browser revision,
// its rows by UUID, its paging, and a recovered session's comparison opened
// from a row (../src/SessionHistoryComparison.tsx) with its range choices,
// changed files and diff. `watchHistoryReads` counts the page's session
// history requests, so a journey can tell none was made before the entry.
import { expect, type Locator, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { reviewCurrentScope } from "./intentReviewChangesOpening.ts";
import { ReviewDiffs } from "./reviewChangesDiffs.ts";

const historyRegion = (page: Page) =>
  parts(page).intent.getByRole("region", {
    name: "Session history",
    exact: true,
  });

const sessionNamed = (within: Locator, sessionId: string) =>
  within.getByRole("article", {
    name: `Published session ${sessionId}`,
    exact: true,
  });

// The session history requests the page has made so far.
export function watchHistoryReads(page: Page) {
  const asked: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.searchParams.get("sessions") === "history") asked.push(url.search);
  });
  return asked;
}

export class HistoricalSessionReview {
  readonly #session: Locator;
  readonly diffs: ReviewDiffs;

  constructor(
    readonly history: SessionHistoryReview,
    session: Locator,
  ) {
    this.#session = session;
    this.diffs = new ReviewDiffs(session, () =>
      session.locator(".intent-story-diff"),
    );
  }

  get #files() {
    return this.#session.getByRole("list", { name: /changed files?$/ });
  }

  async expectStory(story: string | undefined, absent: readonly string[]) {
    if (story !== undefined)
      await expect(
        this.#session.getByText(story, { exact: true }),
      ).toBeVisible();
    for (const other of absent)
      await expect(this.#session.getByText(other, { exact: true })).toHaveCount(
        0,
      );
    return this;
  }

  async expectSharedCheckoutWarning(shown: boolean) {
    const warning = this.#session.getByText(/may include that session's work/);
    await expect(warning).toHaveCount(shown ? 1 : 0);
    return this;
  }

  async chooseRange(name: string) {
    await this.#session.getByRole("radio", { name, exact: true }).check();
    return this;
  }

  // Exactly one changed file, named by its kind and path.
  async expectOnlyChangedFile(words: string) {
    await expect(this.#files.getByRole("button")).toHaveText([words]);
    return this;
  }

  async expectFilesLack(...texts: readonly string[]) {
    for (const text of texts) await expect(this.#files).not.toContainText(text);
    return this;
  }

  async chooseFile(words: string) {
    await this.#files.getByRole("button", { name: words, exact: true }).click();
    return this;
  }

  async backToHistory() {
    await this.history.back.click();
    await expect(this.history.back).toHaveCount(0);
    return this.history;
  }
}

export class SessionHistoryReview {
  readonly region: Locator;
  readonly back: Locator;

  constructor(readonly page: Page) {
    this.region = historyRegion(page);
    this.back = this.region.getByRole("button", {
      name: "Back to session history",
      exact: true,
    });
  }

  // The rows shown, by UUID, include `sessionId`, following Show older
  // sessions while they do not.
  async browseTo(sessionId: string) {
    const row = sessionNamed(this.region, sessionId);
    const older = this.region.getByRole("button", {
      name: "Show older sessions",
      exact: true,
    });
    await expect(row.or(older).first()).toBeVisible();
    while ((await row.count()) === 0) {
      await older.click();
      await expect(row.or(older).first()).toBeVisible();
    }
    await expect(row).toBeVisible();
    return row;
  }

  async open(sessionId: string) {
    const row = await this.browseTo(sessionId);
    await row
      .getByRole("button", { name: "Review session changes", exact: true })
      .click();
    // The list is hidden while the opened comparison carries the same name.
    await expect(this.back).toBeVisible();
    return new HistoricalSessionReview(this, row);
  }
}

// Review changes with no story selected, then its Session history entry.
export async function openSessionHistory(page: Page) {
  await reviewCurrentScope(page);
  await parts(page)
    .intent.getByRole("button", { name: "Session history", exact: true })
    .click();
  const history = new SessionHistoryReview(page);
  await expect(history.region).toBeVisible();
  return history;
}
