// Every button a shown snapshot offers, and nothing else: the banner's
// Sessions, Messages and System settings, Dashboard actions' Recent stories,
// Start session and Review changes, the selected story's own actions, and a
// selected Backlog or Taken card's Detail. Review changes needs a shown
// snapshot; with a story selected it sits inside the Selected story actions,
// after the story's starts. Each queued card has one Reorder handle. A
// story's Starts, Notes, Open terminal, Follow up and whole-story Review
// changes are the row's.
import { expect, type Page } from "@playwright/test";
import { parts } from "./dashboardParts.ts";
import { toolbarReviewChanges } from "./reviewChangesPage.ts";
import { storyCard } from "./storyCardControls.ts";
import { storyActionNames as names } from "./storyActionNames.ts";

export async function expectSnapshotButtons(
  page: Page,
  shown: {
    readonly backlog: readonly string[];
    // The buttons the action row offers for the selected story, if any,
    // besides the row's Review changes among them.
    readonly selectedActions?: number;
    // Whether the selected story's card offers its Detail.
    readonly selectedCardDetail?: boolean;
  },
) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const pageButtons = [
    button("Sessions"),
    button("Messages"),
    parts(page).recentStories,
    button("System settings"),
    page.getByRole("button", { name: /^Start session in / }),
  ];
  const toolbarButtons = [toolbarReviewChanges(page)];
  for (const control of [...pageButtons, ...toolbarButtons]) {
    await expect(control).toHaveCount(1);
  }
  const selectedActions = shown.selectedActions ?? 0;
  const cardDetail = shown.selectedCardDetail === true ? 1 : 0;
  const reviewChangesInGroup = selectedActions > 0 ? 1 : 0;
  await expect(button(names.inspect)).toHaveCount(cardDetail);
  await expect(
    page
      .getByRole("group", { name: names.selectedStoryActions })
      .getByRole("button"),
  ).toHaveCount(selectedActions + reviewChangesInGroup);
  const { backlog, taken } = parts(page);
  for (const title of shown.backlog) {
    const card = storyCard(backlog, title);
    await expect(
      card.getByRole("button", { name: `Reorder ${title}`, exact: true }),
    ).toHaveCount(1);
  }
  await expect(
    taken.getByRole("button", { name: "Review changes", exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole("button")).toHaveCount(
    pageButtons.length +
      toolbarButtons.length +
      selectedActions +
      cardDetail +
      shown.backlog.length,
  );
}
