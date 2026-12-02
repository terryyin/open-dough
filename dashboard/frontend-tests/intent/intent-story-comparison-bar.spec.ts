// A Done story's header and comparison bar: the gray status and identifier
// with the comparison summary, then the title alone; the files toggle and the
// Review scope share a row above the files; Story Home counts the changed
// files; the summary's eye opens the details, which follow the chosen
// comparison.
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  controlsFit,
  expectOneRow,
  fileLayout,
} from "./intent-file-layout-page.ts";
import { intentStoryCompare } from "./intent-story-compare-page.ts";
import {
  doneCompletion,
  openDoneStoryComparison,
} from "./intent-story-compare-stories.ts";

const oid = (digit: string) => digit.repeat(40);
const landedRun = makeMe.aReviewRun
  .keyed("captured-landing")
  .launchedAt("2026-11-01T01:00:00Z")
  .comparing(oid("1"), oid("2"))
  .please();
const launched = new Date(landedRun.launchedAt ?? "").toLocaleString();
const includeMergedChanges = "Include merged changes";

// The Done story's published completion, recorded by `agent` and able to
// include merged changes from oid("8"), offered beside a captured landed run.
const openWithLandedRun = ({ agent = "claude", readRun = () => {} } = {}) =>
  openDoneStoryComparison({
    review: (query) => {
      if (query.run === landedRun.key) readRun();
      return Promise.resolve(
        query.run === landedRun.key
          ? makeMe.aStoryReview
              .landed()
              .adding("landed.txt")
              .onRun(landedRun)
              .please()
          : {
              ...makeMe.aStoryReview
                .published(doneCompletion)
                .by(agent)
                .adding("branch.ts")
                .please({
                  from: oid("8"),
                  changes: makeMe.aStoryReview
                    .adding("branch.ts")
                    .adding("incoming.ts"),
                }),
              runs: [landedRun],
            },
      );
    },
  });

const header = page.getByRole("region", { name: "Selected story" });

const titleBox = (story: ReturnType<typeof intentStoryCompare>) =>
  story.header.element().querySelector("h2")?.getBoundingClientRect();

test("the status row carries the identifier and comparison summary above the title", async () => {
  await openWithLandedRun({ agent: "Kaoru-chan" });
  await page.viewport(1280, 800);
  const story = intentStoryCompare();
  await expect.poll(story.summaryPortraitBeside).toBe("Kaoru-chan");
  for (const box of expectOneRow(story.identity, story.summary))
    expect(box.bottom).toBeLessThanOrEqual(titleBox(story)?.top ?? -Infinity);
});

test("the files toggle and the Review scope share one row between the title and the files", async () => {
  await openWithLandedRun();
  await page.viewport(1280, 800);
  const story = intentStoryCompare();
  const files = fileLayout();
  await expect.element(story.scope).toBeVisible();
  const boxes = expectOneRow(files.toggle, story.scope);
  expect(boxes[0]?.top).toBeGreaterThanOrEqual(
    titleBox(story)?.bottom ?? Infinity,
  );
  const barBottom = Math.max(...boxes.map((box) => box.bottom));
  expect(
    story.viewTab("CI comparison").element().getBoundingClientRect().top,
  ).toBeGreaterThanOrEqual(barBottom);
  expect(files.browser().top).toBeGreaterThanOrEqual(barBottom);
  expect(files.browser().top - barBottom).toBeLessThanOrEqual(32);
});

test("Story Home counts the changed files while the header names neither the count nor the comparison", async () => {
  await openWithLandedRun();
  const story = intentStoryCompare();
  await expect.poll(story.homeCountText).toBe("1 changed file");
  expect(story.headerText()).not.toContain("changed file");
  expect(story.headerText()).not.toContain("Published completion —");
});

test("the header shows no label of its own and no actions beside the title", async () => {
  await openWithLandedRun();
  await expect.element(header).toBeVisible();
  expect(header.element().textContent).not.toContain("Selected story");
  expect(
    header.getByRole("button", { name: /^(Notes|Follow up)/ }).elements(),
  ).toHaveLength(0);
});

test("the comparison controls and the summary fit a 375px page", async () => {
  await openWithLandedRun();
  await page.viewport(375, 800);
  const story = intentStoryCompare();
  await controlsFit(fileLayout().toggle, story.scope, story.summary);
});

test("the details follow the chosen comparison", async () => {
  let runReads = 0;
  await openWithLandedRun({
    readRun: () => {
      runReads += 1;
    },
  });
  const story = intentStoryCompare();
  const runName = `Refinement — ${launched} — 22222222`;
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await expect
    .element(
      story.header.getByRole("radiogroup", { name: "Comparison", exact: true }),
    )
    .not.toBeInTheDocument();
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    runName,
    includeMergedChanges,
  ]);
  await expect
    .element(story.scopeOption(includeMergedChanges))
    .toHaveAttribute("aria-selected", "false");
  await expect
    .element(story.header.getByRole("checkbox", { name: includeMergedChanges }))
    .not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await expect.poll(story.homeCountText).toBe("1 changed file");
  expect(story.summaryPortraitBeside()).toBeUndefined();
  expect(story.details.query()).toBeNull();
  await story.openDetails();
  for (const text of ["Completed", "Baseline", "Completion"])
    await expect.poll(story.detailsText).toContain(text);
  await expect.element(story.refreshButton).toBeVisible();

  await story.includeMerged();
  await expect
    .poll(() => story.scope.element().textContent)
    .toBe("Whole story");
  await story.openScope();
  expect(
    story.scopeList
      .getByRole("option", { selected: true })
      .elements()
      .map((option) => option.textContent),
  ).toEqual(["Whole story", includeMergedChanges]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(story.revisions).toContain(`Baseline ${oid("8")}.`);

  await story.chooseScope(runName);
  await expect.element(story.scope).toHaveTextContent(runName);
  await expect
    .poll(story.detailsText)
    .toContain(`From ${oid("1")} to ${oid("2")}.`);
  await expect.element(story.details).toBeVisible();
  await story.expectMergedIncluded("not offered");
  expect(story.summaryPortraitBeside()).toBeUndefined();

  await story.chooseScope(runName);
  await expect.poll(() => runReads).toBe(2);
  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
});

test("an unreadable comparison is summarized and explained in the details", async () => {
  const explanation = "Published objects are unavailable.";
  await openDoneStoryComparison({
    review: () =>
      Promise.resolve(makeMe.aStoryReview.unavailable(explanation).please()),
  });
  const story = intentStoryCompare();
  await expect.poll(story.summaryText).toContain("No comparison is available.");
  await story.openDetails();
  await expect.poll(story.detailsText).toContain(explanation);
});
