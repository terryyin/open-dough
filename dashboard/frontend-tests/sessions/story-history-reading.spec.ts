// A story card whose Done sessions the page has not read yet says nothing of
// them: an unfinished card shows no Done count, and a Recently done card says
// its sessions are being read and withholds its review mark and Follow up.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardReading, storyCard } from "../navigation/board-reading-page.ts";
import { boardWork, story } from "../navigation/board-work.ts";
import {
  selectedStoryAction,
  selectedStoryNotes,
} from "../page-objects/storyActions.ts";
import {
  doneSessionOf,
  reviewCard,
  reviewStateStore,
  storyA,
} from "../stories/recently-done-review-state-mount-page.ts";
import { historyAnsweringMachine } from "./history-answering-machine.ts";
import { doneCard, heldSessions } from "./recently-done-column-page.ts";
import { doneDisclosure } from "./story-card-done-disclosure-page.ts";

const queued = story("Cache the build", 951);
const taken = story("Tidy the changelog", 952);

// The Done story was marked reviewed between its two sessions.
async function mountCards() {
  const machine = historyAnsweringMachine(
    makeMe.aMachineAnswer
      .observingUnavailable(
        doneSessionOf(storyA, "before-the-mark", 30),
        doneSessionOf(storyA, "after-the-mark", 10),
      )
      .observingDone(doneSessionOf(queued, "queued-done", 20))
      .please(),
  );
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...storyA, completedAt: minutesAgo(40) })
        .please(),
    ])
    .please();
  const work = boardWork([queued], { done, taken: [taken] });
  const settle = machine.hold();
  await mountBoardFrame(
    { ...work, done: { ...done, revision: work.revision } },
    { width: 2400, height: 900 },
    "stories",
    machine.machine,
    {
      awaitSessionsRead: false,
      done: doneReads,
      reviewStates: reviewStateStore(
        { "open-dough": [storyA.identity] },
        { [storyA.identity]: minutesAgo(20) },
      ).read,
    },
  );
  return { asks: machine.asks, settle, card: reviewCard(storyA.title) };
}

test("cards wait for their stories' Done sessions, then show the count, the sessions, the review mark and Follow up", async () => {
  const { asks, settle, card } = await mountCards();
  const reading = card.article.getByText("Reading sessions…");
  await expect.element(reading).toBeVisible();
  await expect.element(storyCard(queued.title)).toBeVisible();
  // The column has no session either, and does not say there are none.
  await expect
    .poll(() => page.getByText("Reading sessions…").all())
    .toHaveLength(2);
  await doneDisclosure(storyCard(queued.title)).isAbsent();
  await card.select();
  await expect
    .element(card.row.getByRole("button", { name: "Notes", exact: true }))
    .toBeVisible();
  expect(selectedStoryAction("Follow up").query()).toBeNull();
  expect(card.markAsReviewed.query()).toBeNull();
  expect(card.reviewedButton.query()).toBeNull();
  expect(card.partiallyReviewed.query()).toBeNull();

  settle("answer");

  await doneDisclosure(storyCard(queued.title)).showsCollapsedCount(1);
  await expect.poll(() => heldSessions(storyA.title).all()).toHaveLength(2);
  await expect.element(card.partiallyReviewed).toBeVisible();
  await expect.element(card.markAsReviewed).toBeVisible();
  await expect.element(selectedStoryAction("Follow up")).toBeVisible();
  expect(reading.query()).toBeNull();
  // One read without history before the published work, then one for every
  // card together, which holds no answer.
  expect(asks.filter(({ names }) => names > 0)).toMatchObject([
    { held: undefined, names: 3 },
  ]);
});

test("a failed read of the needed sessions keeps the cards waiting", async () => {
  const { asks, settle, card } = await mountCards();
  await expect.poll(() => asks.at(-1)?.names).toBe(3);
  const asked = asks.length;

  settle("fail");

  // The developer's own selection follows the failed answer.
  await card.select();
  await expect
    .element(card.article.getByText("Reading sessions…"))
    .toBeVisible();
  await doneDisclosure(storyCard(queued.title)).isAbsent();
  expect(asks).toHaveLength(asked);
});

test("a selected Taken story offers Follow up only once its Done sessions are read and none opens its terminal", async () => {
  const reopenable = story("Reopen the cache", 953);
  const machine = historyAnsweringMachine(
    makeMe.aMachineAnswer
      .observingUnavailable(doneSessionOf(taken, "lost", 30))
      .observingDone(doneSessionOf(reopenable, "reopenable", 20))
      .please(),
  );
  const settle = machine.hold();
  await mountBoardFrame(
    boardWork([], { taken: [taken, reopenable] }),
    { width: 2400, height: 900 },
    "stories",
    machine.machine,
    { awaitSessionsRead: false },
  );
  const followUp = selectedStoryAction("Follow up");
  for (const { title } of [reopenable, taken]) {
    await boardReading.selectStory(title);
    await expect.element(selectedStoryNotes()).toBeVisible();
    expect(followUp.query()).toBeNull();
  }

  settle("answer");

  await expect.element(followUp).toBeVisible();
  await boardReading.selectStory(reopenable.title);
  await expect.element(followUp).not.toBeInTheDocument();
});

test("a chosen session's story beyond the first ten is brought into view once its sessions are read", async () => {
  const stories = Array.from(new Array(12).keys(), (index) => ({
    identity: `SEED-${String(700 + index)}#done`,
    title: `Done story ${String(index + 1)}`,
  }));
  const last = { identity: "SEED-711#done", title: "Done story 12" };
  const machine = historyAnsweringMachine(
    makeMe.aMachineAnswer
      .observingDone(doneSessionOf(last, "of-the-last", 1))
      .please(),
  );
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding(
      stories.map((each, index) =>
        makeMe.aDoneRecord
          .completed({ ...each, completedAt: minutesAgo(10 + index) })
          .please(),
      ),
    )
    .please();
  const work = boardWork([], { done, taken: [] });
  await mountBoardFrame(
    { ...work, done: { ...done, revision: work.revision } },
    { width: 1280, height: 800 },
    "stories",
    machine.machine,
    { done: doneReads },
  );
  await expect.poll(() => machine.asks.at(-1)?.names).toBe(10);
  await page.getByRole("button", { name: /^Sessions/ }).click();
  const list = page.getByRole("region", { name: "Recently done sessions" });
  await list.getByRole("button", { name: "Recently done sessions" }).click();
  const row = list.getByRole("button", { name: last.title });
  await expect.element(row).toBeVisible();
  const settle = machine.hold();
  await row.click();

  const card = doneCard(last.title);
  await expect.element(card.getByText("Reading sessions…")).toBeInTheDocument();
  await expect.poll(() => machine.asks.at(-1)?.names).toBe(12);
  await expect.element(card).not.toBeInViewport();

  settle("answer");

  await expect.element(card).toBeInViewport();
  expect(card.getByText("Reading sessions…").query()).toBeNull();
});
