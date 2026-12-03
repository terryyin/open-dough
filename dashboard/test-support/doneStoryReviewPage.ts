// The selected done story's toolbar review: Mark as reviewed, Reviewed, and
// the Unreview question, in Selected story actions. The card keeps Partially
// reviewed. Published done records and the review state this machine keeps
// are ./recentlyDoneReviewState.ts. Callers that already opened the page use
// `doneStoryReview`; `open` shows Recently done and returns that same owner.

import type { Locator, Page } from "@playwright/test";
import { showColumn } from "./boardPage.ts";
import { parts } from "./dashboardParts.ts";
import { sessionEntriesIn, sessionEntryShowing } from "./sessionEntryParts.ts";
import { expect } from "./dashboardTest.ts";

// Opens the page on Recently done.
export async function openRecentlyDone(page: Page) {
  await page.goto("/");
  await showColumn(page, "Recently done");
  return parts(page).recentlyDone;
}

// A done story's card, named by its title once its record is read, or by
// its identity until then.
export const doneCard = (page: Page, name: string) =>
  parts(page).recentlyDone.getByRole("article", { name, exact: true });

export async function openDoneStoryCard(page: Page, name: string) {
  await openRecentlyDone(page);
  return doneCard(page, name);
}

export const expectNoStorySessions = (card: Locator) =>
  expect(sessionEntriesIn(card)).toHaveCount(0);

export const storyActions = (card: Locator) =>
  card.getByRole("group", { name: "Story actions" });

const selectedStoryActions = (card: Locator) =>
  card.page().getByRole("group", { name: "Selected story actions" });

export const markAsReviewed = (card: Locator) =>
  selectedStoryActions(card).getByRole("button", {
    name: "Mark as reviewed",
    exact: true,
  });

export const reviewedButton = (card: Locator) =>
  selectedStoryActions(card).getByRole("button", {
    name: "Reviewed",
    exact: true,
  });

export const unreviewQuestion = (card: Locator, question: string) =>
  selectedStoryActions(card).getByRole("group", {
    name: question,
    exact: true,
  });

export const cancelUnreview = (question: Locator) =>
  question.getByRole("button", { name: "Cancel", exact: true });

export const confirmUnreview = (question: Locator) =>
  question.getByRole("button", { name: "Unreview", exact: true });

export async function unreviewStory(
  card: Locator,
  question: string,
  using: "mouse" | "keyboard",
) {
  const button = reviewedButton(card);
  const confirm = confirmUnreview(unreviewQuestion(card, question));
  if (using === "keyboard") {
    await button.press("Enter");
    await confirm.press("Enter");
  } else {
    await button.click();
    await confirm.click();
  }
}

// One session entry's review control on a done card, by its session id.
export function sessionReview(card: Locator, sessionId: string) {
  const entry = sessionEntryShowing(card, sessionId);
  const reviewed = entry.getByRole("button", { name: "Reviewed", exact: true });
  return {
    markAsReviewed: entry.getByRole("button", {
      name: "Mark as reviewed",
      exact: true,
    }),
    reviewed,
    unreview: async () => {
      await reviewed.click();
      await confirmUnreview(
        entry.getByRole("group", {
          name: "Unreview this session?",
          exact: true,
        }),
      ).click();
    },
  };
}

export const partiallyReviewed = (card: Locator) =>
  storyActions(card).getByText("Partially reviewed", { exact: true });

export const reviewSaveFailure = (card: Locator, message: string) =>
  selectedStoryActions(card).getByRole("status").filter({ hasText: message });

const wholeStoryReviewOnCard = (card: Locator, name: string) =>
  storyActions(card).getByRole("button", { name, exact: true });

// Nothing is selected, or the selected story is not a listed done entry.
export async function expectNoCompletedStoryReview(card: Locator) {
  await expect(markAsReviewed(card)).toHaveCount(0);
  await expect(reviewedButton(card)).toHaveCount(0);
  await expect(wholeStoryReviewOnCard(card, "Mark as reviewed")).toHaveCount(0);
  await expect(wholeStoryReviewOnCard(card, "Reviewed")).toHaveCount(0);
}

// The selected story's toolbar shows one review action. The card does not.
export async function expectReviewed(card: Locator, reviewed: boolean) {
  await expect(wholeStoryReviewOnCard(card, "Mark as reviewed")).toHaveCount(0);
  await expect(wholeStoryReviewOnCard(card, "Reviewed")).toHaveCount(0);
  if (reviewed) {
    await expect(reviewedButton(card)).toBeVisible();
    await expect(markAsReviewed(card)).toHaveCount(0);
  } else {
    await expect(markAsReviewed(card)).toBeVisible();
  }
  await expect(
    selectedStoryActions(card).getByRole("button", {
      name: "Unreview",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(card.getByText(/unreviewed/i)).toHaveCount(0);
}

function doneReviewCard(page: Page, name: string) {
  const article = doneCard(page, name);
  return {
    article,
    actions: selectedStoryActions(article),
    markAsReviewed: markAsReviewed(article),
    reviewedButton: reviewedButton(article),
    // The Unreview question, and its Cancel and Unreview choices.
    unreviewQuestion(question: string) {
      const group = unreviewQuestion(article, question);
      return {
        group,
        cancel: cancelUnreview(group),
        confirm: confirmUnreview(group),
      };
    },
    saveFailure: (message: string) => reviewSaveFailure(article, message),
    expectReviewed: (reviewed: boolean) => expectReviewed(article, reviewed),
    unreview: (question: string, using: "mouse" | "keyboard") =>
      unreviewStory(article, question, using),
  };
}

// The Recently done column's done-story review actions. Does not navigate.
export function doneStoryReview(page: Page) {
  const review = {
    column: parts(page).recentlyDone,
    card: (name: string) => doneReviewCard(page, name),
    open: async () => {
      await openRecentlyDone(page);
      return review;
    },
  };
  return review;
}
