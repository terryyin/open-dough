// A story selected on the mounted configured page and opened through the
// Dashboard action row's Review changes: a Taken story whose review lists two
// changed files, and a Backlog story with no landed run.

import { expect } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { ReviewQuery, ReviewSource } from "../../src/reviewSource.ts";
import {
  inertCiReads,
  mainPassed,
} from "../intent/intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "../intent/intent-revision-fixtures.ts";
import { intentStoryCompare } from "../intent/intent-story-compare-page.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";

export const wide = { width: 1000, height: 700 };
export const phone = { width: 390, height: 700 };
const firstPath = "dashboard/tests/a-first.spec.ts";
const laterPath = "dashboard/tests/z-later.spec.ts";
const sessionPath = "session-only.txt";
const projectPath = "dashboard/tests/kept.spec.ts";
const projectSource = "kept source line\n";
export const taken = story("Review the selected Taken story", 416);
export const backlog = story("Review a Backlog story with no landed run", 417);

export const actions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });
export const reviewChanges = () =>
  actions().getByRole("button", { name: "Review changes", exact: true });
const intent = page.getByRole("main", { name: "Intent", exact: true });
export const intentChoice = page.getByRole("radio", {
  name: "Intent",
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

export async function selectStory(title: string) {
  const card = storyCard(title);
  await card.getByRole("heading", { name: title, exact: true }).click();
  await boardReading.expectStorySelection(card, true);
}

function takenReview(asked: ReviewQuery[]): ReviewSource {
  return {
    review: (query) => {
      asked.push({ ...query });
      return Promise.resolve(
        query.published === undefined
          ? makeMe.aStoryReview.adding(laterPath).adding(firstPath).please()
          : makeMe.aStoryReview.adding(sessionPath).please(),
      );
    },
    fileDiff: (query) =>
      Promise.resolve(
        makeMe.aReviewedFileDiff
          .adding(query.path ?? firstPath, "changed line")
          .please(),
      ),
    fileText: () =>
      Promise.resolve({
        kind: "text",
        baseline: null,
        tree: "changed line\n",
      }),
  };
}

export async function mountTakenReview(viewport: {
  width: number;
  height: number;
}) {
  const asked: ReviewQuery[] = [];
  await mountBoardFrame(
    boardWork([], { taken: [taken] }),
    viewport,
    "stories",
    {},
    {
      intentReads: intentReadsPublishing(
        locationsSelecting(firstPath, laterPath),
        {
          [firstPath]: "changed line\n",
          [laterPath]: "later line\n",
        },
      ),
      ci: inertCiReads({ readStatus: () => Promise.resolve(mainPassed) }),
      review: takenReview(asked),
    },
  );
  return asked;
}

export async function expectFirstChangedFile(asked: readonly ReviewQuery[]) {
  const storyView = intentStoryCompare();
  await expect.element(intentChoice).toBeChecked();
  await expect
    .element(intent)
    .toHaveAttribute("data-selected-story", taken.identity);
  await expect
    .element(
      storyView.pathReading.getByRole("heading", {
        name: `Added ${firstPath}`,
        exact: true,
      }),
    )
    .toBeVisible();
  expect(
    asked.some(
      (query) =>
        query.identity === taken.identity &&
        query.taken === "true" &&
        query.published === undefined,
    ),
  ).toBe(true);
  expect(asked.every((query) => query.published === undefined)).toBe(true);
}

export async function openBacklogReview() {
  await mountBoardFrame(
    boardWork([backlog]),
    wide,
    "stories",
    {},
    {
      intentReads: intentReadsPublishing(locationsSelecting(projectPath), {
        [projectPath]: projectSource,
      }),
      ci: inertCiReads(),
    },
  );
  await selectStory(backlog.title);
  await expect.element(reviewChanges()).toBeVisible();
  await reviewChanges().click();
}

export const noComparison = () =>
  intentStoryCompare().header.getByRole("status");
