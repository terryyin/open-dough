// Session history in Review changes with no story selected
// (../../src/SessionHistory.tsx): its entry beside the Project Intent views,
// the region it opens, a published session row by UUID, its paging and retry,
// and a row's recovered comparison with its ranges, files and Back.
import { expect } from "vitest";
import { page } from "vitest/browser";
import { reviewChanges } from "./back-to-board-page.ts";

const intent = page.getByRole("main", { name: "Intent", exact: true });
const entry = intent.getByRole("button", {
  name: "Session history",
  exact: true,
});
export const sessionHistory = intent.getByRole("region", {
  name: "Session history",
  exact: true,
});

export const historicalSession = (sessionId: string) =>
  sessionHistory.getByRole("article", {
    name: `Published session ${sessionId}`,
    exact: true,
  });

export const olderSessions = sessionHistory.getByRole("button", {
  name: "Show older sessions",
  exact: true,
});

export const noPrunedSessions = sessionHistory.getByText(
  "No pruned sessions in this project's history.",
  { exact: true },
);

export const unavailableHistory = sessionHistory.getByRole("alert");

export const tryAgain = sessionHistory.getByRole("button", {
  name: "Try again",
  exact: true,
});

// Review changes with nothing selected, where Session history is offered.
export async function openReviewChanges() {
  await reviewChanges.click();
  await expect.element(entry).toBeVisible();
}

export async function openSessionHistory() {
  await entry.click();
  await expect.element(sessionHistory).toBeVisible();
}

// The existing review sync notice for PROBLEM, shown beside the rows.
export const syncNotice = (problem: string) =>
  sessionHistory.getByText(
    `Review not refreshed: origin could not be synced (${problem}).`,
    { exact: false },
  );

export const sessionHistoryEntry = entry;

// A row's Review session changes opens its comparison in place of the list.
export const reviewHistoricalSession = (sessionId: string) =>
  historicalSession(sessionId).getByRole("button", {
    name: "Review session changes",
    exact: true,
  });

export async function openHistoricalSession(sessionId: string) {
  await reviewHistoricalSession(sessionId).click();
  await expect.element(backToHistory).toBeVisible();
}

export const backToHistory = sessionHistory.getByRole("button", {
  name: "Back to session history",
  exact: true,
});

export const historicalRange = (name: string) =>
  sessionHistory.getByRole("radio", { name, exact: true });

export const historicalFile = (words: string) =>
  sessionHistory.getByRole("button", { name: words, exact: true });

// A folder's disclosure in an opened comparison's file tree.
export const historicalFolderToggle = (
  disclosure: "Collapse" | "Expand",
  folder: string,
) =>
  sessionHistory.getByRole("button", {
    name: `${disclosure} ${folder}`,
    exact: true,
  });

export const historicalFolderName = (folder: string) =>
  sessionHistory.getByRole("button", { name: folder, exact: true });

// A line of the opened file's diff, by its text.
export const historicalDiffLine = (text: string) =>
  sessionHistory.getByText(text, { exact: true });
