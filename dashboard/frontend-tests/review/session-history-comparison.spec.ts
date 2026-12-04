// Session history in Review changes opens a pruned session's recovered
// comparison from its row, reading only the recovered scope on the pin the
// history answered, and Back returns to the rows as they were shown.

import { expect, test } from "vitest";
import { userEvent, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { ReviewSource } from "../../src/reviewSource.ts";
import {
  continuation,
  historyAnswering,
  mountReview,
  pin,
} from "./session-history-mount.ts";
import {
  backToHistory,
  historicalDiffLine,
  historicalFile,
  historicalFolderName,
  historicalFolderToggle,
  historicalRange,
  historicalSession,
  olderSessions,
  openHistoricalSession,
  openReviewChanges,
  openSessionHistory,
  sessionHistory,
} from "./session-history-page.ts";

const rangeText = "the range's own change";

// The review boundary answering each recovered range's own file, and the
// review queries asked.
function recoveredRanges() {
  const asked: Record<string, string>[] = [];
  const review: ReviewSource = {
    review: (query) => {
      asked.push({ ...query });
      const position = Number(query["run"] ?? "0") + 1;
      return Promise.resolve(
        makeMe.aStoryReview
          .publishedSession({ range: { position, of: 2 } })
          .adding(`docs/range-${String(position - 1)}.txt`)
          .please(),
      );
    },
    fileDiff: ({ path }) =>
      Promise.resolve(
        makeMe.aReviewedFileDiff.adding(String(path), rangeText).please(),
      ),
    fileText: () =>
      Promise.resolve({ kind: "text", baseline: null, tree: `${rangeText}\n` }),
  };
  return { asked, review };
}

test("a history row opens its recovered comparison on the history's pin, and Back returns to the rows shown", async () => {
  const linked = makeMe.aSessionRecord
    .forExecutionOf("SEED-1#linked-story")
    .closedAt("2026-09-01T10:00:00.000Z")
    .please();
  const older = makeMe.aSessionRecord
    .closedAt("2026-08-01T10:00:00.000Z")
    .please();
  const history = historyAnswering(
    { kind: "answered", pin, sessions: [linked], continuation },
    { kind: "answered", pin, sessions: [older] },
  );
  const ranges = recoveredRanges();
  await mountReview(history, undefined, ranges.review);
  await openReviewChanges();
  await openSessionHistory();
  await olderSessions.click();

  await openHistoricalSession(older.sessionId);
  await expect.element(historicalFile("Added docs/range-0.txt")).toBeVisible();
  await historicalRange("Published range 2 of 2").click();
  await expect.element(historicalFile("Added docs/range-1.txt")).toBeVisible();
  await expect
    .element(historicalFile("Added docs/range-0.txt"))
    .not.toBeInTheDocument();
  expect(ranges.asked).toEqual([
    { source: "open-dough", recovered: older.sessionId, pin },
    { source: "open-dough", recovered: older.sessionId, pin, run: "1" },
  ]);

  await backToHistory.click();
  await expect.element(historicalSession(linked.sessionId)).toBeVisible();
  await expect.element(historicalSession(older.sessionId)).toBeVisible();
  await expect.element(backToHistory).not.toBeInTheDocument();
  expect(history.asked).toHaveLength(2);
});

async function expectReachable(control: Locator) {
  control.element().scrollIntoView({ block: "nearest", inline: "nearest" });
  await expect.element(control).toBeInViewport();
}

test("opened at 400% zoom, a recovered comparison scrolls no page sideways and its ranges, files, diff and Back stay reachable", async () => {
  const session = makeMe.aSessionRecord
    .forExecutionOf("SEED-1#a-story-with-a-long-identity-name")
    .closedAt("2026-09-01T10:00:00.000Z")
    .please();
  const history = historyAnswering({
    kind: "answered",
    pin,
    sessions: [session],
  });
  // A 1280px desktop at 400% zoom has 320px of layout width.
  await mountReview(
    history,
    { width: 320, height: 256 },
    recoveredRanges().review,
  );
  await openReviewChanges();
  await openSessionHistory();
  await openHistoricalSession(session.sessionId);

  const file = historicalFile("Added docs/range-0.txt");
  (backToHistory.element() as HTMLElement).focus();
  for (const control of [
    historicalRange("Published range 1 of 2"),
    historicalFolderToggle("Collapse", "docs"),
    historicalFolderName("docs"),
    file,
  ]) {
    await userEvent.tab();
    await expect.element(control).toHaveFocus();
  }
  await userEvent.keyboard("{Enter}");
  const diffLine = historicalDiffLine(`+${rangeText}`).or(
    historicalDiffLine(rangeText),
  );
  for (const control of [
    backToHistory,
    historicalRange("Published range 2 of 2"),
    historicalFolderToggle("Collapse", "docs"),
    file,
    diffLine.first(),
  ])
    await expectReachable(control);
  expect(
    document.documentElement.scrollWidth,
    "the page does not scroll sideways",
  ).toBe(document.documentElement.clientWidth);
  const region = sessionHistory.element();
  expect(region.scrollWidth, "the history does not overflow sideways").toBe(
    region.clientWidth,
  );

  await historicalFolderToggle("Collapse", "docs").click();
  await expect.element(file).not.toBeInTheDocument();
  await historicalFolderToggle("Expand", "docs").click();
  await expect.element(file).toBeVisible();
});
