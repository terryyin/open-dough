// The Done history a page waits for before the machine first answers, after a
// failed read, and once its views need less of it.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { storyCard } from "../navigation/board-reading-page.ts";
import { boardWork } from "../navigation/board-work.ts";
import { selectedStoryAction } from "../page-objects/storyActions.ts";
import { storyA } from "../stories/recently-done-review-state-mount-page.ts";
import { historyAnsweringMachine } from "./history-answering-machine.ts";
import { heldSessions } from "./recently-done-column-page.ts";
import { pollNow, pollOnDemand } from "./recently-done-sidebar-mount-page.ts";
import { doneDisclosure } from "./story-card-done-disclosure-page.ts";
import {
  cardsMachine,
  mountCards,
  queued,
} from "./story-history-cards-page.ts";

test("while the machine has not answered yet, a Recently done card says its sessions are being read and offers no review mark or Follow up", async () => {
  const card = await mountCards({
    read: () => Promise.resolve(undefined),
  });
  await card.select();
  await expect
    .element(card.row.getByRole("button", { name: "Notes", exact: true }))
    .toBeVisible();

  await expect
    .element(card.article.getByText("Reading sessions…"))
    .toBeVisible();
  expect(selectedStoryAction("Follow up").query()).toBeNull();
  expect(card.markAsReviewed.query()).toBeNull();
  expect(card.reviewedButton.query()).toBeNull();
  expect(card.partiallyReviewed.query()).toBeNull();
});

test("the next check after a failed read shows the sessions the cards waited for", async () => {
  pollOnDemand();
  const machine = cardsMachine();
  const settle = machine.hold();
  const card = await mountCards(machine.machine);
  await expect.poll(() => machine.asks.at(-1)?.names).toBe(3);
  settle("fail");

  await expect
    .poll(() => {
      pollNow();
      return heldSessions(storyA.title).all();
    })
    .toHaveLength(2);
  await doneDisclosure(storyCard(queued.title)).showsCollapsedCount(1);
  await expect.element(card.partiallyReviewed).toBeVisible();
});

test("showing fewer stories reads nothing, and the next check repeats the history already held", async () => {
  pollOnDemand();
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding(
      Array.from(new Array(12).keys(), (index) =>
        makeMe.aDoneRecord
          .completed({
            identity: `SEED-${String(700 + index)}#done`,
            title: `Done story ${String(index + 1)}`,
            completedAt: minutesAgo(10 + index),
          })
          .please(),
      ),
    )
    .please();
  const work = boardWork([], { done, taken: [] });
  const machine = historyAnsweringMachine(makeMe.aMachineAnswer.please());
  await mountBoardFrame(
    { ...work, done: { ...done, revision: work.revision } },
    { width: 1280, height: 800 },
    "stories",
    machine.machine,
    { done: doneReads },
  );
  await page.getByRole("button", { name: /older entries$/ }).click();
  await expect.poll(() => machine.asks.at(-1)?.names).toBe(12);
  const asked = machine.asks.length;
  const latest = page.getByRole("button", { name: "Show latest 10" });
  await latest.click();
  await expect.element(latest).not.toBeInTheDocument();
  expect(machine.asks).toHaveLength(asked);

  await expect
    .poll(() => {
      pollNow();
      return machine.asks[asked];
    })
    .toEqual({ held: "1".padStart(40, "0"), names: 12, latest: 0 });
});
