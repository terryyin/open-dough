// Every button a shown snapshot with no selected story offers, and nothing
// else: the banner's Sessions, Recent stories (when a project is selected),
// System settings, Start session, the badge legend, the Board's Refresh, and
// each card's detail toggle and Notes, plus Review changes and Follow up on
// Taken cards without open sessions. No Start is offered: a Backlog story's
// Starts are the action row's while it is selected.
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
  await expect(page.getByRole("button", { name: detailToggle })).toHaveCount(
    shown.cards,
  );
  await expect(button("Notes")).toHaveCount(shown.cards);
  const taken = parts(page).taken;
  await expect(reviewChanges(taken)).toHaveCount(shown.takenCards);
  await expect(storyFollowUp(taken)).toHaveCount(shown.takenCards);
  await expect(page.getByRole("button")).toHaveCount(
    fixedBannerButtons.length + shown.cards * 2 + shown.takenCards * 2,
  );
}
