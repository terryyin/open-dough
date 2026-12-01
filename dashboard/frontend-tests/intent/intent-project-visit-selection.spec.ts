// Page selection changes in Intent (../../src/IntentPerspective.tsx): a story
// selected on the Board opens in review and keeps its reading, Optimization
// Candidates stays chosen across Back to Board, and clearing selection opens
// Project Intent's CI status, even after reading Optimization Candidates.
import { expect, test } from "vitest";
import { intentCandidates, intentViewTab } from "./intent-candidates-page.ts";
import { chooseWholeProject } from "./intent-recent-stories-page.ts";
import { intentCiStatus } from "./intent-ci-status-page.ts";
import {
  deepSpec,
  intent,
  intentContext,
  mountProjectVisit,
  selectTakenStoryInIntent,
  story,
} from "./intent-project-visit-fixtures.ts";
import { returnToBoard, reviewChanges } from "../review/back-to-board-page.ts";

test("Optimization Candidates stays chosen across Back to Board, a story selected on the Board opens in review, and clearing lands on Project Intent's CI status after project scope was on Optimization Candidates", async () => {
  await mountProjectVisit();
  await reviewChanges.click();
  await intentCandidates().choose();
  await returnToBoard("pointer");
  await reviewChanges.click();
  await expect
    .element(intentViewTab("Optimization Candidates"))
    .toHaveAttribute("aria-selected", "true");
  await returnToBoard("pointer");
  await selectTakenStoryInIntent();
  await story.file(deepSpec).click();
  await expect.element(story.pathReading).toBeVisible();
  await expect
    .element(
      intent.getByRole("region", { name: "Selected story", exact: true }),
    )
    .toBeVisible();
  await expect.poll(intentContext).toBe("story");

  await chooseWholeProject();
  await expect.element(intent).not.toHaveAttribute("data-selected-story");
  await expect
    .element(
      intent.getByRole("region", { name: "Selected story", exact: true }),
    )
    .not.toBeInTheDocument();
  await expect
    .element(
      intent.getByRole("heading", { name: "No story selected", exact: true }),
    )
    .toBeVisible();
  await expect.poll(intentContext).toBe("project");
  await expect
    .element(
      intent.getByRole("region", { name: "Project Intent", exact: true }),
    )
    .toBeVisible();
  await expect
    .element(intentViewTab("CI status"))
    .toHaveAttribute("aria-selected", "true");
  await intentCiStatus().judges("main");
});
