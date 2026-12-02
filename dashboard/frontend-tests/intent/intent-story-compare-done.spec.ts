// A Done story whose worktree is retired chooses in Intent's Compare, through
// Review changes' own selection, between its published completion and one of
// its captured landed runs. Its Intent locations follow the
// selected result. The case's review answers own the Git judgment.
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { StoryReview } from "../../src/storyReviewContract.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";
import {
  doneCompletion,
  openDoneStoryComparison,
  publishedCompletion,
} from "./intent-story-compare-stories.ts";

const oid = (digit: string) => digit.repeat(40);
const older = makeMe.aReviewRun
  .keyed("capture-older-run")
  .launchedAt("2026-01-01T10:00:00.000Z")
  .comparing(oid("1"), oid("2"))
  .please();
const newer = makeMe.aReviewRun
  .keyed("capture-newer-run")
  .launchedAt("2026-01-02T12:00:00.000Z")
  .comparing(oid("3"), oid("4"))
  .please();
const runs = [newer, older];
// How Intent names a run's launch.
const launched = (run: typeof older) =>
  new Date(run.launchedAt ?? "").toLocaleString();
const landedOn = (run: typeof older, name: string) =>
  makeMe.aStoryReview.landed().adding(`${name}.txt`).onRun(run, runs).please();
const landedRuns: Readonly<Record<string, StoryReview>> = {
  [older.key]: landedOn(older, "older"),
  [newer.key]: landedOn(newer, "newer"),
};

const openDoneWithCapturedRuns = () =>
  openDoneStoryComparison({
    review: (query) =>
      Promise.resolve(
        query.historical === "true"
          ? { ...publishedCompletion(), runs }
          : (landedRuns[query.run ?? ""] ?? publishedCompletion()),
      ),
  });

test("a Done story chooses each captured result and returns to Whole story", async () => {
  const { locationRevisions, outsideCalls } = await openDoneWithCapturedRuns();
  const story = intentStoryCompare();

  // Whole story opens on Published completion and offers both landed runs.
  await expect.element(story.scope).toHaveTextContent("Whole story");
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    `Refinement — ${launched(newer)} — 44444444`,
    `Refinement — ${launched(older)} — 22222222`,
  ]);
  await expect.element(story.collapsedControl).not.toBeInTheDocument();
  await expect.poll(story.revisions).toContain(doneCompletion.slice(0, 7));

  // Landed runs and the older run list its changes and name its tree.
  await story.chooseLatestLanding();
  await story.expectRunChosen(newer.key);
  await expect.poll(story.treeText).toContain("newer.txt");
  await story.chooseRun(older.key);
  await story.expectRunChosen(older.key);
  await expect.poll(story.treeText).toContain("older.txt");
  await expect.poll(story.revisions).toContain(oid("2").slice(0, 7));

  // Each run reads locations from its accepted result. That read follows the
  // shown review in its own effect, so wait for it.
  await expect
    .poll(() => new Set(locationRevisions))
    .toEqual(new Set([doneCompletion, oid("4"), oid("2")]));

  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.revisions).toContain(doneCompletion.slice(0, 7));
  expect(outsideCalls()).toEqual([]);
});

test("Intent names the launch, destination and captured revisions of the landed run being compared", async () => {
  await openDoneWithCapturedRuns();
  const story = intentStoryCompare();
  await story.chooseLatestLanding();
  await story.chooseRun(older.key);
  await story.openDetails();

  await expect
    .element(
      story.header.getByRole("heading", { name: "Landed run", exact: true }),
    )
    .toBeVisible();
  await expect
    .poll(story.revisions)
    .toMatch(/Refinement launched .*, delivered to origin\/main\./);
  await expect
    .element(story.header.getByText(launched(older), { exact: true }))
    .toBeVisible();
  await expect
    .poll(story.revisions)
    .toContain(`From ${oid("1")} to ${oid("2")}.`);
});

test("Review scope lists the landed runs newest first and selects the older run by keyboard", async () => {
  await openDoneWithCapturedRuns();
  const story = intentStoryCompare();
  await story.chooseLatestLanding();
  await story.expectRunChosen(newer.key);
  story.scope.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(story.scopeList).toBeVisible();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await story.expectRunChosen(older.key);
  await expect.poll(story.treeText).toContain("older.txt");
});

test("a newer default run moves an unchosen run but not a chosen one while the old run is still listed", async () => {
  let landedDefault = landedOn(older, "older");
  let defaultsAsked = 0;
  const { outsideCalls } = await openDoneStoryComparison({
    review: (query) => {
      if (query.historical !== "true")
        return Promise.resolve(landedRuns[query.run ?? ""] ?? landedDefault);
      defaultsAsked += 1;
      return Promise.resolve(landedDefault);
    },
  });
  const story = intentStoryCompare();
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.treeText).toContain("older.txt");

  // A later default naming the newer run moves Intent to it when no run was
  // chosen.
  landedDefault = landedOn(newer, "newer");
  await story.refresh();
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect.poll(story.treeText).toContain("newer.txt");

  // After choosing the older run, a newer default keeps it.
  await story.chooseRun(older.key);
  await story.expectRunChosen(older.key);
  const asked = defaultsAsked;
  await story.refresh();
  await expect.poll(() => defaultsAsked).toBeGreaterThan(asked);
  await story.expectRunChosen(older.key);
  expect(outsideCalls()).toEqual([]);
});
