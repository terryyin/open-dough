// Every button a shown snapshot offers, and nothing else: the banner's
// Sessions, Messages and System settings, Dashboard actions' Recent stories,
// Start session and Review changes, the badge legend, the Board's Refresh, and
// the Selected story actions for a selected story. Review changes needs a shown
// snapshot. No card offers an action of its own: a story's Starts, Inspect
// story, Notes, Open terminal, Follow up and whole-story Review changes are
// the row's.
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
  const pageButtons = [
    button("Sessions"),
    button("Messages"),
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
    pageButtons.length + toolbarButtons.length + selectedActions,
  );
}
