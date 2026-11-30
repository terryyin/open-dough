// Inventory of buttons with a shown snapshot: Sessions and System settings
// in the banner, Recent stories, Start session and Review changes in Dashboard
// actions, the badge legend, the Board's Refresh, and the card controls.
// Review changes requires a snapshot and only appears in Dashboard actions.
// The snapshot selects no story, so it offers no selected story actions.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { toolbarReviewChanges } from "./reviewChangesPage.ts";
import { detailToggle, storyCardLaunchActions } from "./storyCardControls.ts";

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
  const pageButtons = [
    button("Sessions"),
    parts(page).recentStories,
    button("System settings"),
    page.getByRole("button", { name: /^Start session in / }),
    parts(page).preparationHelp,
    button("Refresh"),
  ];
  const toolbarButtons = [toolbarReviewChanges(page)];
  for (const control of [...pageButtons, ...toolbarButtons]) {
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
  await expect(
    taken.getByRole("button", { name: "Review changes", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(
    pageButtons.length +
      toolbarButtons.length +
      shown.backlogCards * storyCardLaunchActions.length +
      shown.cards * 2,
  );
}
