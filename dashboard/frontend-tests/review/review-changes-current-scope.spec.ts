// Review changes in the Dashboard action row opens the selected story's
// whole-story comparison. The card buttons stay for this interim.

import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { ReviewQuery, ReviewSource } from "../../src/reviewSource.ts";
import { fitsViewport } from "../navigation/frame-icon-control.ts";
import {
  inertCiReads,
  mainPassed,
} from "../intent/intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "../intent/intent-revision-fixtures.ts";
import { intentStoryCompare } from "../intent/intent-story-compare-page.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { recentStories } from "../navigation/dashboard-header-reading.ts";

const wide = { width: 1000, height: 700 };
const phone = { width: 390, height: 700 };
const firstPath = "dashboard/tests/a-first.spec.ts";
const laterPath = "dashboard/tests/z-later.spec.ts";
const sessionPath = "session-only.txt";
const projectPath = "dashboard/tests/kept.spec.ts";
const projectSource = "kept source line\n";
const taken = story("Review the selected Taken story", 416);
const backlog = story("Review a Backlog story with no landed run", 417);

const actions = () =>
  page.getByRole("navigation", { name: "Dashboard actions", exact: true });
const reviewChanges = () =>
  actions().getByRole("button", { name: "Review changes", exact: true });
const intent = page.getByRole("main", { name: "Intent", exact: true });
const intentChoice = page.getByRole("radio", { name: "Intent", exact: true });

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

function edge(control: { element: () => Element }, side: "left" | "right") {
  return control.element().getBoundingClientRect()[side];
}

async function selectStory(title: string) {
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

async function mountTakenReview(viewport: { width: number; height: number }) {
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

async function expectFirstChangedFile(asked: readonly ReviewQuery[]) {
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

test("a selected Taken story opens its first changed file in Intent", async () => {
  const asked = await mountTakenReview(wide);
  await selectStory(taken.title);

  await expect.element(reviewChanges()).toBeVisible();
  expect(
    reviewChanges()
      .element()
      .querySelector(".dashboard-action-label")
      ?.checkVisibility() ?? false,
  ).toBe(true);
  expect(edge(reviewChanges(), "left")).toBeGreaterThanOrEqual(
    edge(recentStories, "right"),
  );
  expect(
    edge(
      actions().getByRole("button", {
        name: "Start session in Open Dough",
        exact: true,
      }),
      "right",
    ),
  ).toBeCloseTo(edge(actions(), "right"), 0);

  await reviewChanges().click();
  await expectFirstChangedFile(asked);
});

test("a selected Backlog story with no landed run explains that no comparison is available", async () => {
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

  const storyView = intentStoryCompare();
  await expect.element(intentChoice).toBeChecked();
  await expect
    .element(
      storyView.header.getByRole("heading", {
        name: backlog.title,
        exact: true,
      }),
    )
    .toBeVisible();
  await expect
    .element(storyView.header.getByRole("status"))
    .toHaveTextContent("No comparison is available.");
});

test("at 390px Review changes is an icon that opens the same scope", async () => {
  const asked = await mountTakenReview(wide);
  await selectStory(taken.title);
  await page.viewport(phone.width, phone.height);

  await expect.element(reviewChanges()).toHaveAccessibleName("Review changes");
  expect(
    reviewChanges()
      .element()
      .querySelector(".dashboard-action-label")
      ?.checkVisibility() ?? false,
  ).toBe(false);
  expect(
    reviewChanges()
      .element()
      .querySelector("svg.lucide-git-compare")
      ?.checkVisibility() ?? false,
  ).toBe(true);
  expect(edge(reviewChanges(), "left")).toBeGreaterThanOrEqual(
    edge(recentStories, "right"),
  );
  const tooltip = reviewChanges()
    .element()
    .parentElement?.querySelector(".frame-tooltip > span");
  if (tooltip === null || tooltip === undefined)
    throw new Error("Review changes has no tooltip.");
  expect(tooltip.textContent).toBe("Review changes");
  await reviewChanges().hover();
  await expect
    .poll(() => tooltip.checkVisibility() && fitsViewport(tooltip))
    .toBe(true);
  await userEvent.unhover(reviewChanges());

  await reviewChanges().click();
  await expectFirstChangedFile(asked);
});
