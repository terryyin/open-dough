// Review changes in the Dashboard action row keeps Project Intent when no
// story is selected, where the toolbar leads with Back to Board and Recent
// stories prints Whole project. Back to Board returns to the Board with nothing selected,
// and browser history moves between the two.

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
import {
  backToBoard,
  expectBoard,
  expectBoardWith,
  expectReviewToolbar,
  returnToBoard,
  reviewChanges,
} from "./back-to-board-page.ts";

const wide = { width: 1000, height: 700 };
const projectPath = "dashboard/tests/kept.spec.ts";
const projectSource = "kept source line\n";
const intent = page.getByRole("main", { name: "Intent", exact: true });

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

function mountProjectBoard() {
  return mountBoardFrame(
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
}

const noStorySelected = page.getByRole("heading", {
  name: "No story selected",
  exact: true,
});

test("with nothing selected Review changes keeps the Project Intent file and view", async () => {
  await mountProjectBoard();
  await reviewChanges.click();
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
  await returnToBoard("pointer");
  await expectBoard();

  await expect.element(reviewChanges).toBeVisible();
  await reviewChanges.click();

  await expect.element(backToBoard).toBeVisible();
  await expect.element(noStorySelected).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: projectPath, exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByRole("tab", { name: "Proof", exact: true }))
    .toHaveAttribute("aria-selected", "true");
  expect(intent.element().getAttribute("data-selected-story")).toBeNull();
});

test("Project Intent's toolbar leads with Back to Board and Recent stories prints Whole project", async () => {
  await mountProjectBoard();
  await reviewChanges.click();
  await expect.element(noStorySelected).toBeVisible();

  await expectReviewToolbar("Whole project");
});

test("Back to Board from Project Intent returns to the Board with nothing selected, and Back and Forward move between them", async () => {
  await mountProjectBoard();
  await expect.element(reviewChanges).toBeVisible();
  await reviewChanges.click();
  await expect.element(noStorySelected).toBeVisible();

  await returnToBoard("keyboard");
  await expectBoardWith(undefined);
  history.back();
  await expect.element(noStorySelected).toBeVisible();
  history.forward();
  await expect.element(intent).not.toBeInTheDocument();
});
