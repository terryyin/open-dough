// Every button a shown snapshot offers, and nothing else: the banner's
// Sessions, Recent stories (when a project is selected), System settings,
// Start session, the badge legend, the Board's Refresh, each card's detail
// toggle and Notes, Review changes and Follow up on Taken cards without open
// sessions, and the action row's Selected story actions for a selected
// story. No card offers a Start: a Backlog story's Starts are the row's.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import {
  detailToggle,
  reviewChanges,
  storyFollowUp,
} from "./storyCardControls.ts";

export async function expectSnapshotButtons(
  page: Page,
  shown: {
    readonly takenCards: number;
    readonly cards: number;
    // The buttons the action row offers for the selected story, if any.
    readonly selectedActions?: number;
  },
) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const fixedBannerButtons = [
    button("Sessions"),
    parts(page).recentStories,
    button("System settings"),
    page.getByRole("button", { name: /^Start session in / }),
    parts(page).preparationHelp,
    button("Refresh"),
  ];
  for (const control of fixedBannerButtons) {
    await expect(control).toHaveCount(1);
  }
  const board = parts(page).board;
  await expect(board.getByRole("button", { name: detailToggle })).toHaveCount(
    shown.cards,
  );
  await expect(
    board.getByRole("button", { name: "Notes", exact: true }),
  ).toHaveCount(shown.cards);
  const selectedActions = shown.selectedActions ?? 0;
  await expect(
    page
      .getByRole("group", { name: "Selected story actions" })
      .getByRole("button"),
  ).toHaveCount(selectedActions);
  const taken = parts(page).taken;
  await expect(reviewChanges(taken)).toHaveCount(shown.takenCards);
  await expect(storyFollowUp(taken)).toHaveCount(shown.takenCards);
  await expect(page.getByRole("button")).toHaveCount(
    fixedBannerButtons.length +
      shown.cards * 2 +
      shown.takenCards * 2 +
      selectedActions,
  );
}
