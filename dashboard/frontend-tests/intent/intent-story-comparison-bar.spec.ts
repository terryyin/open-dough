// A Done story's header and comparison bar: the gray status and identifier
// with the comparison summary, then the title alone; the files toggle, the
// comparison choice and Include merged changes share a row above the files;
// Story Home counts the changed files; the summary's eye opens the details,
// which follow the chosen comparison.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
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

// The Done story's published completion, recorded by `agent` and able to
// include merged changes from oid("8"), offered beside a captured landed run.
const openWithLandedRun = ({ agent = "claude" } = {}) =>
  openDoneStoryComparison({
    review: (query) =>
      Promise.resolve(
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
      ),
  });

const header = page.getByRole("region", { name: "Selected story" });

test("the status row carries the summary above the title, the comparison controls share one row above the files, and Story Home counts the changed files", async () => {
  await openWithLandedRun({ agent: "Kaoru-chan" });
  await page.viewport(1280, 800);
  const story = intentStoryCompare();
  const files = fileLayout();
  await expect.poll(story.summaryPortraitBeside).toBe("Kaoru-chan");
  const heading = story.header.element().querySelector("h2");
  const status = expectOneRow(story.identity, story.summary);
  for (const box of status)
    expect(box.bottom).toBeLessThanOrEqual(
      heading?.getBoundingClientRect().top ?? -Infinity,
    );
  const row = [
    files.toggle,
    story.choice("Published completion"),
    story.includeMerged,
  ];
  const boxes = expectOneRow(...row);
  expect(boxes[0]?.top).toBeGreaterThanOrEqual(
    heading?.getBoundingClientRect().bottom ?? Infinity,
  );
  await expect.poll(story.homeCountText).toBe("1 changed file");
  expect(story.headerText()).not.toContain("changed file");
  expect(story.headerText()).not.toContain("Published completion —");
  const barBottom = Math.max(...boxes.map((box) => box.bottom));
  expect(
    story.viewTab("CI comparison").element().getBoundingClientRect().top,
  ).toBeGreaterThanOrEqual(barBottom);
  expect(files.browser().top).toBeGreaterThanOrEqual(barBottom);
  expect(files.browser().top - barBottom).toBeLessThanOrEqual(32);

  await expect.element(header).toBeVisible();
  expect(header.element().textContent).not.toContain("Selected story");
  expect(
    header.getByRole("button", { name: /^(Notes|Follow up)/ }).elements(),
  ).toHaveLength(0);

  await page.viewport(375, 800);
  await controlsFit(...row, story.summary);
});

test("the details follow the chosen comparison", async () => {
  await openWithLandedRun();
  const story = intentStoryCompare();
  await expect.poll(story.homeCountText).toBe("1 changed file");
  expect(story.summaryPortraitBeside()).toBeUndefined();
  expect(story.details.query()).toBeNull();
  await story.openDetails();
  for (const text of ["Completed", "Baseline", "Completion"])
    await expect.poll(story.detailsText).toContain(text);
  await expect.element(story.refreshButton).toBeVisible();

  await story.chooseRun(landedRun.key);
  await expect
    .poll(story.detailsText)
    .toContain(`From ${oid("1")} to ${oid("2")}.`);
  await expect.element(story.details).toBeVisible();
  await expect.element(story.includeMerged).not.toBeInTheDocument();
  expect(story.summaryPortraitBeside()).toBeUndefined();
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
