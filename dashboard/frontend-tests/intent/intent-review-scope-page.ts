// The selected story's Review scope dropdown in its Compare group
// (./intent-story-compare-page.ts): its closed combobox announces the chosen
// scope, and its open list offers comparisons, sessions and settings.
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
  const mergedChanges = scopeOption("Include merged changes");
  const options = scopeList.getByRole("option");
  const landingChoices = options.and(compare.getByCSS('[id*="-run:"]'));
  const runChoice = (key: string) =>
    landingChoices.and(
      compare.getByCSS(`[id$="-run:${encodeURIComponent(key)}"]`),
    );
  const openScope = async () => {
    if (scopeList.query() === null) await activate(scope);
    await expect.element(scopeList).toBeVisible();
  };
  const choose = async (option: Locator) => {
    await openScope();
    await activate(option);
  };
  return {
    scope,
    // The closed dropdown's whole text.
    scopeText: () => textOf(scope.query()).trim(),
    scopeList,
    scopeOption,
    openScope,
    includeMerged: () => choose(mergedChanges),
    expectMergedIncluded: async (included: boolean | "not offered") => {
      if (included === "not offered" && scope.query() === null) {
        return;
      }
      await openScope();
      if (included === "not offered") {
        await expect.element(mergedChanges).not.toBeInTheDocument();
      } else {
        await expect
          .element(mergedChanges)
          .toHaveAttribute("aria-selected", String(included));
      }
      await activate(scope);
    },
    chooseRun: (key: string) => choose(runChoice(key)),
    chooseLatestLanding: () => choose(landingChoices.first()),
    expectRunChosen: async (key: string) => {
      await openScope();
      const choice = runChoice(key);
      await expect.element(choice).toHaveAttribute("aria-selected", "true");
      const name = textOf(choice.element()).trim();
      await activate(scope);
      await expect.element(scope).toHaveTextContent(name);
    },
    // The scope dropdown's options by name, opening it first.
    scopeNames: async () => {
      await openScope();
      return options.elements().map((option) => textOf(option).trim());
    },
    // Chooses the scope named `name` from the opened dropdown.
    chooseScope: (name: string) => choose(scopeOption(name)),
  };
}

// An execution session's Review scope option is named by its close time.
export const executionName = ({ closedAt }: { readonly closedAt: string }) =>
  `Execution — ${new Date(closedAt).toLocaleString()}`;
