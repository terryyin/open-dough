// A chosen session's CI comparison measures its chosen recorded range as the
// selected range; while that range is read, or without a published record,
// it measures nothing and says so; Whole story restores the story's own
// comparison and its chosen run. Sessions chosen together have no build of
// their own: they measure only the chosen one of their ranges. The case's
// review answers, keyed by `published`, `together` and `run`, own the
// recorded pairs.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { CiComparisonRange } from "../../src/selectedCiComparison.ts";
import { combinedChangesUnbuilt } from "../../src/storyCiComparisonWording.ts";
import { heldReply, measuringSelections } from "./intent-ci-evidence-page.tsx";
import {
  comparisonRead,
  intentStoryCompare,
  executionName,
} from "./intent-story-compare-page.ts";
import {
  doneCompletion,
  doneIdentity,
  doneSource,
  openDoneStoryComparison,
  publishedCompletion,
} from "./intent-story-compare-stories.ts";

const execution = makeMe.aSessionRecord
  .forExecutionOf(doneIdentity)
  .closedAt(new Date(Date.now() - 3_600_000).toISOString())
  .please();
const executionScope = executionName(execution);
const first: CiComparisonRange = { start: "3".repeat(40), end: "4".repeat(40) };
const second: CiComparisonRange = {
  start: "5".repeat(40),
  end: "8".repeat(40),
};
const range = (position: number, { start, end }: CiComparisonRange) =>
  makeMe.aStoryReview
    .publishedSession({ range: { position, of: 2 } })
    .between(start, end)
    .adding(`range-${String(position)}.txt`)
    .please();

test("a chosen session's CI comparison measures its chosen range and Whole story restores the story's", async () => {
  const asked: CiComparisonRange[] = [];
  await openDoneStoryComparison({
    publishedSessions: [execution],
    review: (query) =>
      Promise.resolve(
        query.published === undefined
          ? publishedCompletion()
          : query.run === "1"
            ? range(2, second)
            : range(1, first),
      ),
    ci: measuringSelections(asked),
  });
  const story = intentStoryCompare();
  await story.chooseTab("CI comparison");
  await comparisonRead(story.landedEndpoint).not.toBe("");
  const measured = story.landedEndpoint();
  expect(asked).toEqual([]);

  await story.chooseScope(executionScope);
  await expect.poll(() => asked.at(-1)).toEqual(first);

  await story.chooseScope("Published range 2 of 2");
  await expect.poll(() => asked.at(-1)).toEqual(second);
  expect(story.noteIn("CI comparison")).toBeNull();

  await story.chooseScope("Whole story");
  await comparisonRead(story.landedEndpoint).toBe(measured);
  expect(asked).toEqual([first, second]);
});

test("a chosen session's held read measures nothing until its range arrives", async () => {
  const asked: CiComparisonRange[] = [];
  const held = heldReply<ReturnType<typeof range>>();
  await openDoneStoryComparison({
    publishedSessions: [execution],
    review: (query) =>
      query.published === undefined
        ? Promise.resolve(publishedCompletion())
        : held.promise,
    ci: measuringSelections(asked),
  });
  const story = intentStoryCompare();
  await story.chooseTab("CI comparison");
  await comparisonRead(story.landedEndpoint).not.toBe("");

  await story.chooseScope(executionScope);
  await comparisonRead(() => story.viewText("CI comparison")).toContain(
    "Reading the story's changes…",
  );
  expect(story.landedEndpoint()).toBe("");
  expect(story.noteIn("CI comparison")).toBeNull();
  expect(asked).toEqual([]);

  held.resolve(range(1, first));
  await expect.poll(() => asked.at(-1)).toEqual(first);
  expect(story.noteIn("CI comparison")).toBeNull();
});

test("a session without a published record measures nothing and says so; Whole story measures the story again", async () => {
  const launched = makeMe.aLaunchRecord
    .refining({ identity: doneIdentity, title: "Done", source: doneSource.id })
    .reportingThrough({
      origin: "https://dashboard.example",
      reference: "0b7d3c1e-9f2a-4c5b-8d6e-1a2b3c4d5e6f",
      command: "node report.mjs",
    })
    .inClaudeSession({ sessionId: "launched-here" })
    .launchedAt(new Date(Date.now() - 7_200_000).toISOString())
    .markedDoneAt(new Date(Date.now() - 5_400_000).toISOString())
    .please();
  const launchedName = `Refinement — ${new Date(launched.launchedAt).toLocaleString()}`;
  const asked: CiComparisonRange[] = [];
  await openDoneStoryComparison({
    machine: makeMe.aMachineAnswer.observingDone(launched).please(),
    review: () => Promise.resolve(publishedCompletion()),
    ci: measuringSelections(asked),
  });
  const story = intentStoryCompare();
  await story.chooseTab("CI comparison");
  await comparisonRead(story.landedEndpoint).not.toBe("");
  const measured = story.landedEndpoint();

  await story.chooseScope(launchedName);
  await comparisonRead(() => story.viewText("CI comparison")).toContain(
    "This session published no comparison.",
  );
  expect(story.landedEndpoint()).toBe("");
  expect(story.noteIn("CI comparison")).toBeNull();
  expect(story.viewText("CI comparison")).not.toContain("Check again");
  expect(asked).toEqual([]);

  await story.chooseScope("Whole story");
  await comparisonRead(story.landedEndpoint).toBe(measured);
});

test("Whole story returns to the published completion after a session visit", async () => {
  const run = makeMe.aReviewRun
    .keyed("capture-run")
    .launchedAt("2026-01-01T10:00:00.000Z")
    .comparing("1".repeat(40), "2".repeat(40))
    .please();
  const published = makeMe.aStoryReview
    .published(doneCompletion)
    .modifying("dashboard/tests/folder/a.spec.ts")
    .please();
  const asked: CiComparisonRange[] = [];
  await openDoneStoryComparison({
    publishedSessions: [execution],
    review: (query) =>
      Promise.resolve(
        query.published !== undefined
          ? range(1, first)
          : query.historical === "true"
            ? { ...published, runs: [run] }
            : query.run === run.key
              ? makeMe.aStoryReview
                  .landed()
                  .modifying("dashboard/tests/folder/a.spec.ts")
                  .onRun(run)
                  .please()
              : published,
      ),
    ci: measuringSelections(asked),
  });
  const story = intentStoryCompare();
  await story.chooseTab("CI comparison");
  await story.chooseRun(run.key);
  await story.expectRunChosen(run.key);
  const runRange = { start: "1".repeat(40), end: "2".repeat(40) };
  await expect.poll(() => asked.at(-1)).toEqual(runRange);

  await story.chooseScope(executionScope);
  await expect.poll(() => asked.at(-1)).toEqual(first);
  expect(await story.scopeNames()).toEqual([
    "Whole story",
    executionScope,
    "Published range 1 of 2",
    "Published range 2 of 2",
  ]);

  await story.chooseScope("Whole story");
  await expect.element(story.scope).toHaveTextContent("Whole story");
  await story.openDetails();
  await expect.poll(story.detailsText).toContain("Completion");
  expect(story.detailsText()).not.toContain(`From ${runRange.start}`);
});

test("sessions chosen together measure no combined build, only the range chosen among theirs", async () => {
  const executed = makeMe.aSessionRecord
    .forExecutionOf(doneIdentity)
    .closedAt(new Date(Date.now() - 3_600_000).toISOString())
    .closing({ base: first.start, candidate: first.end })
    .please();
  const fix = makeMe.aSessionRecord
    .forStory(doneIdentity)
    .closedAt(new Date(Date.now() - 1_800_000).toISOString())
    .closing({ base: second.start, candidate: second.end })
    .please();
  const fixName = `Title unavailable — ${new Date(fix.closedAt).toLocaleString()}`;
  const asked: CiComparisonRange[] = [];
  await openDoneStoryComparison({
    publishedSessions: [fix, executed],
    review: (query) =>
      Promise.resolve(
        query.together !== undefined
          ? makeMe.aStoryReview
              .publishedSession()
              .between(first.start, "9".repeat(40))
              .adding("combined.txt")
              .please()
          : query.published === undefined
            ? publishedCompletion()
            : range(1, first),
      ),
    ci: measuringSelections(asked),
  });
  const story = intentStoryCompare();
  await story.chooseTab("CI comparison");
  await comparisonRead(story.landedEndpoint).not.toBe("");
  await story.chooseScope(executionName(executed));
  await expect.poll(() => asked.at(-1)).toEqual(first);

  await story.chooseScope(`Ad hoc ${fixName}`);
  await expect.poll(story.treeText).toContain("combined.txt");
  expect(story.viewText("CI comparison")).toContain(combinedChangesUnbuilt);
  const fixRange = `${fixName} 5555555 → 8888888`;
  expect(story.ciRanges()).toEqual([
    `${executionName(executed)} 3333333 → 4444444`,
    fixRange,
  ]);
  expect(asked).toEqual([first]);

  await story.chooseCiRange(fixRange);
  await expect.poll(() => asked.at(-1)).toEqual(second);
  expect(asked).toEqual([first, second]);
});
