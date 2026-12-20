// Recently done reads the published sessions of the stories it shows: a card
// waits for its own before its review mark and Follow up, an older entry brings
// its own, and a newer revision or a failed read never turns unread ones into
// none. An opened sidebar row waits the same way.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import {
  publishedSessionRecordSchema,
  type PublishedSessionRecord,
} from "../../src/publishedSessionRecord.ts";
import { ReadProblem } from "../../src/readProblem.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";
import {
  doneSessionOf,
  reviewCard,
  reviewStateStore,
} from "../stories/recently-done-review-state-mount-page.ts";
import { publishedListing } from "./published-listing-supply.ts";
import { doneCard, recentlyDone } from "./recently-done-column-page.ts";
import { cueOf } from "./recently-done-review-cue-mount-page.ts";
import { mountSessions } from "./recently-done-sidebar-mount-page.ts";

const stories = Array.from(new Array(12).keys(), (index) => ({
  identity: `SEED-${String(700 + index)}#done`,
  title: `Done story ${String(index + 1)}`,
}));
const storyAt = (index: number) => {
  const story = stories.at(index);
  if (story === undefined) throw new Error("No story.");
  return story;
};
const newest = storyAt(0);
const oldest = storyAt(-1);

const publishedFor = (identity: string, closed: number) =>
  publishedSessionRecordSchema.parse(
    makeMe.aSessionRecord
      .forExecutionOf(identity)
      .closedAt(minutesAgo(closed))
      .please(),
  );
const publishedEntry = (title: string, { sessionId }: PublishedSessionRecord) =>
  doneCard(title).getByRole("article", {
    name: `Published session ${sessionId}`,
    exact: true,
  });
const readingWords = (title: string) =>
  doneCard(title).getByText("Reading sessions…");
const problem = recentlyDone().getByText(
  /^Published sessions could not be read\./,
);

async function mountDone(
  listing: ReturnType<typeof publishedListing>,
  shown = stories,
) {
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding(
      shown.map((story, index) =>
        makeMe.aDoneRecord
          .completed({ ...story, completedAt: minutesAgo(40 + index) })
          .please(),
      ),
    )
    .please();
  const work = boardWork([], { taken: [], done });
  const catalogued = {
    ...work,
    done: { ...done, revision: work.revision },
  };
  const frame = await mountBoardFrame(
    catalogued,
    { width: 2400, height: 900 },
    "stories",
    {
      answer: makeMe.aMachineAnswer
        .observingUnavailable(doneSessionOf(newest, "kept-here", 30))
        .please(),
    },
    {
      awaitSessionsRead: false,
      done: doneReads,
      listPublishedSessions: listing.list,
      reviewStates: reviewStateStore(
        { "open-dough": [newest.identity] },
        { [newest.identity]: minutesAgo(20) },
      ).read,
    },
  );
  return {
    revision: work.revision,
    refreshTo: (revision: string) => {
      frame.queueSnapshot({ ...catalogued, revision });
      frame.revisionChanged(revision);
    },
  };
}

test("a card waits for its published sessions before its review mark and Follow up, and one read names every shown story", async () => {
  const record = publishedFor(newest.identity, 10);
  const listing = publishedListing([record]);
  const settle = listing.hold();
  const { revision } = await mountDone(listing);
  const card = reviewCard(newest.title);
  await card.select();
  await expect
    .element(card.row.getByRole("button", { name: "Notes", exact: true }))
    .toBeVisible();
  await expect.element(readingWords(newest.title)).toBeVisible();
  expect(card.reviewedButton.query()).toBeNull();
  expect(card.markAsReviewed.query()).toBeNull();
  expect(selectedStoryAction("Follow up").query()).toBeNull();

  settle();

  // Published after the story was marked reviewed.
  await expect.element(card.partiallyReviewed).toBeVisible();
  await expect.element(publishedEntry(newest.title, record)).toBeVisible();
  await expect.element(selectedStoryAction("Follow up")).toBeVisible();
  await expect.element(readingWords(newest.title)).not.toBeInTheDocument();
  expect(listing.asks).toEqual([{ revision, names: 10 }]);
});

test("an older entry brings its published sessions while the shown ones stay, and showing fewer reads nothing", async () => {
  const shown = publishedFor(newest.identity, 10);
  const older = publishedFor(oldest.identity, 12);
  const listing = publishedListing([shown, older]);
  const { revision } = await mountDone(listing);
  await expect.element(publishedEntry(newest.title, shown)).toBeVisible();
  const settle = listing.hold();
  await page.getByRole("button", { name: /older entries$/ }).click();
  await expect.element(readingWords(oldest.title)).toBeVisible();
  await expect.element(publishedEntry(newest.title, shown)).toBeVisible();
  await expect.element(readingWords(newest.title)).not.toBeInTheDocument();

  settle();

  await expect.element(publishedEntry(oldest.title, older)).toBeInTheDocument();
  const latest = page.getByRole("button", { name: "Show latest 10" });
  await latest.click();
  await expect.element(latest).not.toBeInTheDocument();
  expect(listing.asks).toEqual([
    { revision, names: 10 },
    { revision, names: 12 },
  ]);
});

test("a newer revision keeps the shown published sessions until it answers", async () => {
  const before = publishedFor(newest.identity, 10);
  const added = publishedFor(newest.identity, 5);
  const listing = publishedListing([before]);
  const { refreshTo } = await mountDone(listing);
  await expect.element(publishedEntry(newest.title, before)).toBeVisible();
  listing.publish([before, added]);
  const settle = listing.hold();
  const next = "b".repeat(40);
  refreshTo(next);
  await expect.poll(() => listing.asks.at(-1)?.revision).toBe(next);
  await expect.element(publishedEntry(newest.title, before)).toBeVisible();
  expect(readingWords(newest.title).query()).toBeNull();

  settle();

  await expect.element(publishedEntry(newest.title, added)).toBeVisible();
});

test("a failed read is reported and frees the cards, and a newer revision recovers it", async () => {
  const record = publishedFor(newest.identity, 10);
  const listing = publishedListing([record]);
  const settle = listing.hold();
  const { refreshTo } = await mountDone(listing);
  await expect.element(readingWords(newest.title)).toBeVisible();

  settle(new ReadProblem("The origin listing failed."));

  await expect.element(problem).toBeVisible();
  await expect.element(readingWords(newest.title)).not.toBeInTheDocument();
  expect(publishedEntry(newest.title, record).query()).toBeNull();
  expect(listing.asks).toHaveLength(1);

  refreshTo("b".repeat(40));

  await expect.element(publishedEntry(newest.title, record)).toBeVisible();
  await expect.element(problem).not.toBeInTheDocument();
});

test("a Board with no Done story reads no published sessions", async () => {
  const listing = publishedListing([]);
  await mountDone(listing, []);
  await expect
    .element(recentlyDone().getByRole("heading", { name: /^Recently done/ }))
    .toBeVisible();
  expect(listing.asks).toEqual([]);
});

test("an opened sidebar row waits for its story's published sessions before it needs review", async () => {
  const session = doneSessionOf(newest, "sidebar-row", 30);
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...newest, completedAt: minutesAgo(40) })
        .please(),
    ])
    .please();
  const listing = publishedListing([]);
  const settle = listing.hold();
  const shown = await mountSessions(
    makeMe.aMachineAnswer.observingDone(session).please(),
    {
      view: "roster",
      done: { "open-dough": done },
      doneBodies: doneReads,
      reviewStates: reviewStateStore().read,
      listPublishedSessions: listing.list,
    },
  );
  await shown.header.click();
  await expect.poll(() => listing.asks).toHaveLength(1);
  await expect.poll(shown.titles).toEqual([newest.title]);
  expect(cueOf(shown.row(newest.title))).toBe(false);

  settle();

  await expect.poll(() => cueOf(shown.row(newest.title))).toBe(true);
});
