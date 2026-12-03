// Session history in Review changes with no story selected
// (../../src/SessionHistory.tsx): its entry beside the Project Intent views,
// the region it opens, a published session row by UUID, its paging and retry.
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
