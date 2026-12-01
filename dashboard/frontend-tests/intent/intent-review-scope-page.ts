// The selected story's Review scope dropdown in its Compare group
// (./intent-story-compare-page.ts): its closed combobox announces the chosen
// scope, and its open list offers Whole story and each session.
import { expect } from "vitest";
import type { Locator } from "vitest/browser";

const textOf = (element: Element | null | undefined) =>
  element?.textContent ?? "";

export function intentReviewScope(
  compare: Locator,
  activate: (control: Locator) => Promise<void>,
) {
  const scope = compare.getByRole("combobox", {
    name: "Review scope",
    exact: true,
  });
  const scopeList = compare.getByRole("listbox", { name: "Review scope" });
  const scopeOption = (name: string) =>
    scopeList.getByRole("option", { name, exact: true });
  const openScope = async () => {
    if (scopeList.query() === null) await activate(scope);
    await expect.element(scopeList).toBeVisible();
  };
  return {
    scope,
    scopeList,
    scopeOption,
    // The scope dropdown's options by name, opening it first.
    scopeNames: async () => {
      await openScope();
      return [...scopeList.element().querySelectorAll('[role="option"]')].map(
        (option) => textOf(option).trim(),
      );
    },
    // Chooses the scope named `name` from the opened dropdown.
    chooseScope: async (name: string) => {
      await openScope();
      await expect.element(scopeOption(name)).toBeVisible();
      (scopeOption(name).element() as HTMLElement).click();
    },
  };
}

// An execution session's Review scope option is named by its close time.
export const executionName = ({ closedAt }: { readonly closedAt: string }) =>
  `Execution — ${new Date(closedAt).toLocaleString()}`;
