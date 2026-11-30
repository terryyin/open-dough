// A story's review in Intent. Compare and commit controls use the shared
// review components. File choices and the selected diff share the Intent browser.
import { expect, type Locator, type Page } from "@playwright/test";
import {
  storyReviewWaitMs,
  type StoryReview,
} from "../src/storyReviewContract.ts";
import { parts } from "./dashboardPage.ts";
import {
  expectFilesShown,
  filesColumn,
  filesToggle,
  storyFilesReading,
  storySummary,
  goToStoryHome,
} from "./intentModePage.ts";
import { ReviewComparison } from "./reviewChangesComparison.ts";
import { ReviewContext } from "./reviewChangesContext.ts";
import { ReviewLandedRun } from "./reviewChangesLandedRun.ts";
import { ReviewDiffs } from "./reviewChangesDiffs.ts";
import {
  intentDiffReading,
  intentStory,
  showComparisonDetails,
  storyHeaderReading,
  storyTitle,
} from "./support/intentStoryPage.ts";
import { reviewAfter } from "./support/launchLandingReview.ts";
import { reviewRefresh } from "./support/reviewControls.ts";
import { IntentReviewFiles } from "./intentReviewFiles.ts";
import { fileSource, sourceRevision } from "./intentCodeBrowsePage.ts";

export class IntentReviewChanges {
  readonly #intent: Locator;
  readonly #header: Locator;
  readonly comparison: ReviewComparison;
  readonly files: IntentReviewFiles;
  readonly diffs: ReviewDiffs;
  readonly landedRun: ReviewLandedRun;
  readonly context: ReviewContext;

  constructor(
    readonly page: Page,
    readonly answer: StoryReview,
  ) {
    this.#intent = parts(page).intent;
    this.#header = storySummary(this.#intent);
    const reach = () => showComparisonDetails(this.#header);
    this.comparison = intentReviewComparison(this.#intent);
    this.landedRun = new ReviewLandedRun(this.#header, reach);
    this.context = new ReviewContext(this.#header, reach);
    this.files = new IntentReviewFiles(this.#intent);
    const diff = intentDiffReading(this.#intent);
    this.diffs = new ReviewDiffs(this.#intent, (file) =>
      file === undefined
        ? diff.container
        : diff.container.filter({
            has: page.getByRole("heading", { name: file, exact: true }),
          }),
    );
  }

  async expectRead() {
    await expect(this.#refresh).toBeEnabled({ timeout: storyReviewWaitMs });
    return this;
  }

  followUpComparison() {
    return intentStory(this.#intent).followUpComparison();
  }

  async expectText(text: string | RegExp) {
    await expect(this.#header).toContainText(text);
    return this;
  }

  async expectNoText(text: string | RegExp) {
    await expect(this.#header).not.toContainText(text);
    return this;
  }

  async expectStory(title: string) {
    await expect(storyTitle(this.#intent)).toHaveText(title);
    return this;
  }

  async expectCompletedAt(completedAt: string) {
    await this.#openDetails();
    const { revisions } = storyHeaderReading(this.#intent);
    await expect(revisions.locator("time")).toHaveAttribute(
      "datetime",
      completedAt,
    );
    return this;
  }

  async expectHistoricalSourceExplanation(message: string) {
    await expect(
      this.#intent.getByText(message, { exact: true }),
    ).toBeVisible();
    return this;
  }

  async expectFeedback(message: string | RegExp) {
    await expect(this.#header.getByRole("status")).toContainText(message);
    return this;
  }

  async expectRetrySyncAvailable() {
    await expect(this.#retrySync).toBeVisible();
    await expect(this.#retrySync).toBeEnabled();
    return this;
  }

  async expectRetrySyncUnavailable() {
    await expect(this.#retrySync).toHaveCount(0);
    return this;
  }

  async retrySync(using: "mouse" | "keyboard" = "mouse") {
    await (using === "keyboard"
      ? this.#retrySync.press("Enter")
      : this.#retrySync.click());
    return this;
  }

  async expectHistoricalSource(file: string, revision: string, text: string) {
    await expect(fileSource(this.#intent, file)).toContainText(text);
    await expect(sourceRevision(this.#intent, file)).toContainText(
      `at revision ${revision.slice(0, 7)}`,
    );
    return this;
  }

  async refresh(using: "mouse" | "keyboard" = "mouse") {
    await this.#openDetails();
    await (using === "keyboard"
      ? this.#refresh.press("Enter")
      : this.#refresh.click());
    return this;
  }

  async expectRefreshFocused() {
    await expect(this.#refresh).toBeFocused();
    return this;
  }

  async hideFiles(using: "mouse" | "keyboard" = "mouse") {
    return this.setFilesShown(false, using);
  }

  async setFilesShown(shown: boolean, using: "mouse" | "keyboard" = "mouse") {
    const toggle = filesToggle(this.#intent);
    await (using === "keyboard" ? toggle.press("Enter") : toggle.click());
    await expectFilesShown(this.#intent, shown);
    return this;
  }

  readingToMeasure() {
    return this.#intent.locator(".intent-reading");
  }

  filesToMeasure() {
    return filesColumn(this.#intent);
  }

  async returnToDevelopment() {
    await returnToBoard(this.page);
  }

  async expectFilesHidden() {
    await expectFilesShown(this.#intent, false);
    return this;
  }

  // Refresh sits in the comparison details the summary's eye reveals.
  async #openDetails() {
    await showComparisonDetails(this.#header);
  }

  get #refresh() {
    return reviewRefresh(this.#header, { exact: true });
  }

  get #retrySync() {
    return this.#header.getByRole("button", {
      name: "Retry sync",
      exact: true,
    });
  }

  // Preserve the real snapshot response for assertions about Git's inputs.
  async refreshAndAnswer(using: "mouse" | "keyboard" = "mouse") {
    await this.#openDetails();
    const answer = await reviewAfter(
      this.page,
      this.#refresh,
      using,
      "settled",
    );
    return new IntentReviewChanges(this.page, answer);
  }
}

// The comparison Intent's story summary shows; its choices sit in the
// details the summary's eye reveals.
export function intentReviewComparison(intent: Locator) {
  const header = storySummary(intent);
  return new ReviewComparison(header, () => showComparisonDetails(header));
}

export const expectIntentReviewOpened = (intent: Locator) =>
  expect(storySummary(intent)).toBeVisible();

export const expectIntentReviewFocused = (
  intent: Locator,
  target: "feedback" | "file" = "file",
) =>
  expect(
    target === "file" ? storyFilesReading(intent) : storySummary(intent),
  ).toBeFocused();

export const returnToIntentReviewHome = (intent: Locator) =>
  goToStoryHome(intent, "keyboard");

// The review's Back to Board, pressed from the keyboard, leaves review for
// the project's Board.
export async function returnToBoard(page: Page) {
  await page
    .getByRole("button", { name: "Back to Board", exact: true })
    .press("Enter");
  await expect(parts(page).board).toBeVisible();
  await expect(parts(page).intent).toHaveCount(0);
}
