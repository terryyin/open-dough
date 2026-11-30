// Review changes in the Dashboard action row keeps Project Intent when no
// story is selected.

import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  inertCiReads,
  mainPassed,
} from "../intent/intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "../intent/intent-revision-fixtures.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";

const wide = { width: 1000, height: 700 };
const projectPath = "dashboard/tests/kept.spec.ts";
const projectSource = "kept source line\n";

const actions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });
const reviewChanges = () =>
  actions().getByRole("button", { name: "Review changes", exact: true });
const intent = page.getByRole("main", { name: "Intent", exact: true });
const intentChoice = page.getByRole("radio", { name: "Intent", exact: true });
const development = page.getByRole("radio", {
  name: "Development",
  exact: true,
});

function locationsSelecting(...paths: readonly string[]) {
  return makeMe.anIntentLocationsAnswer
    .locating(
      makeMe.anIntentLocation
        .at("dashboard/tests")
        .ofKind("typescript", ["**/*.spec.ts"])
        .selecting(...paths)
        .please(),
    )
    .please();
}

test("with nothing selected Review changes keeps the Project Intent file and view", async () => {
  await mountBoardFrame(
    boardWork([], { revision: "b".repeat(40) }),
    wide,
    "stories",
    {},
    {
      intentReads: intentReadsPublishing(locationsSelecting(projectPath), {
        [projectPath]: projectSource,
      }),
      ci: inertCiReads({ readStatus: () => Promise.resolve(mainPassed) }),
    },
  );
  await intentChoice.click();
  const files = page.getByRole("list", { name: "Repository files" });
  const file = () =>
    page.getByRole("button", { name: projectPath, exact: true });
  for (let guard = 0; file().query() === null && guard < 6; guard += 1) {
    await files
      .getByRole("button", { name: /^Expand / })
      .first()
      .click();
  }
  await file().click();
  await expect.element(file()).toHaveAttribute("aria-pressed", "true");
  const proof = page.getByRole("tab", { name: "Proof", exact: true });
  await proof.click();
  await expect.element(proof).toHaveAttribute("aria-selected", "true");
  await development.click();

  await expect.element(reviewChanges()).toBeVisible();
  await reviewChanges().click();

  await expect.element(intentChoice).toBeChecked();
  await expect
    .element(
      page.getByRole("heading", { name: "No story selected", exact: true }),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: projectPath, exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByRole("tab", { name: "Proof", exact: true }))
    .toHaveAttribute("aria-selected", "true");
  expect(intent.element().getAttribute("data-selected-story")).toBeNull();
});
