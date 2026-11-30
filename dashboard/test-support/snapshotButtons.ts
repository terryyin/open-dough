// Every button a shown snapshot offers, and nothing else: the banner's
// Sessions, Recent stories (when a project is selected), System settings,
// the toolbar's Review changes and Start session, the badge legend, the
// Board's Refresh, each Backlog card's launch actions, and each card's
// detail toggle and Notes, plus Review changes and Follow up on Taken cards
// without open sessions. The toolbar's Review changes is absent until a
// snapshot is shown.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import {
  detailToggle,
  reviewChanges,
  storyCardLaunchActions,
  storyFollowUp,
} from "./storyCardControls.ts";

export async function expectSnapshotButtons(
  page: Page,
  shown: {
    readonly backlogCards: number;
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
    parts(page).dashboardActions.getByRole("button", {
      name: "Review changes",
      exact: true,
    }),
    page.getByRole("button", { name: /^Start session in / }),
    parts(page).preparationHelp,
    button("Refresh"),
  ];
  for (const control of fixedBannerButtons) {
    await expect(control).toHaveCount(1);
  }
  for (const action of storyCardLaunchActions) {
    await expect(button(action)).toHaveCount(shown.backlogCards);
  }
  await expect(page.getByRole("button", { name: detailToggle })).toHaveCount(
    shown.cards,
  );
  await expect(button("Notes")).toHaveCount(shown.cards);
  const taken = parts(page).taken;
  await expect(reviewChanges(taken)).toHaveCount(shown.takenCards);
  await expect(storyFollowUp(taken)).toHaveCount(shown.takenCards);
  await expect(page.getByRole("button")).toHaveCount(
    fixedBannerButtons.length +
      shown.backlogCards * storyCardLaunchActions.length +
      shown.cards * 2 +
      shown.takenCards * 2,
  );
}
