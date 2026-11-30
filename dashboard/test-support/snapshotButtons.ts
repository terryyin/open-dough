// Every button a shown snapshot offers, and nothing else: the banner's
// Sessions, Recent stories (when a project is selected), System settings,
// Start session, the badge legend, the Board's Refresh, the toolbar's
// Review changes, and the action row's Selected story actions for a selected
// story. The toolbar's Review changes is absent until a snapshot is shown.
// No card offers an action of its own: a story's Starts, Inspect story, Notes,
// Open terminal, Follow up and whole-story Review changes are the row's.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { toolbarReviewChanges } from "./reviewChangesPage.ts";

export async function expectSnapshotButtons(
  page: Page,
  shown: {
    // The buttons the action row offers for the selected story, if any.
    readonly selectedActions?: number;
  } = {},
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
  const toolbarButtons = [toolbarReviewChanges(page)];
  for (const control of [...fixedBannerButtons, ...toolbarButtons]) {
    await expect(control).toHaveCount(1);
  }
  const selectedActions = shown.selectedActions ?? 0;
  await expect(
    page
      .getByRole("group", { name: "Selected story actions" })
      .getByRole("button"),
  ).toHaveCount(selectedActions);
  const taken = parts(page).taken;
  await expect(
    taken.getByRole("button", { name: "Review changes", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(
    fixedBannerButtons.length + toolbarButtons.length + selectedActions,
  );
}
