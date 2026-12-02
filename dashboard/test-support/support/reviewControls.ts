// Story review controls, without a read or snapshot wait. The caller owns
// whether it needs the answer or is deliberately leaving it pending.
import { expect, type Locator } from "@playwright/test";

export const reviewScope = (review: Locator) =>
  review.getByRole("combobox", { name: "Review scope", exact: true });

export const reviewScopeList = (review: Locator) =>
  review.getByRole("listbox", { name: "Review scope", exact: true });

export const reviewScopeOptions = (review: Locator) =>
  reviewScopeList(review).getByRole("option");

export async function openReviewScope(
  review: Locator,
  using: "mouse" | "keyboard" | "touch" = "mouse",
) {
  const list = reviewScopeList(review);
  if ((await list.count()) === 0) {
    const scope = reviewScope(review);
    if (using === "keyboard") await scope.press("Enter");
    else if (using === "touch") await scope.tap();
    else await scope.click();
  }
  await expect(list).toBeVisible();
  return list;
}

export async function pressReviewScopeOption(
  review: Locator,
  option: Locator,
  key: string,
) {
  const target = await option.getAttribute("id");
  const ids = await reviewScopeOptions(review).evaluateAll((options) =>
    options.map(({ id }) => id),
  );
  const list = reviewScopeList(review);
  await list.press("Home");
  for (let index = 0; index < ids.indexOf(target ?? ""); index += 1)
    await list.press("ArrowDown");
  await list.press(key);
}

// Refresh can be pressed without waiting for the read it starts.
export const reviewRefresh = (
  review: Locator,
  { exact = false }: { exact?: boolean } = {},
) => review.getByRole("button", { name: "Refresh", exact });
