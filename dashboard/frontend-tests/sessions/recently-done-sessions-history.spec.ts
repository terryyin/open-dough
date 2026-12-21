// The Sessions sidebar's Recently done sessions on a page whose reads name
// the Done history it needs: which newest sessions the list asks for, and that
// it lists them without a gap and ends where the machine keeps no more.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { minutesAgo } from "../../../Distribution/tests/support/testDataDefaults.mjs";
import { historyAnsweringMachine } from "./history-answering-machine.ts";
import { heldSessions } from "./recently-done-column-page.ts";
import {
  adHocSessions,
  mountSessions,
  openSessionRow,
  pollNow,
  pollOnDemand,
} from "./recently-done-sidebar-mount-page.ts";

const day = 24 * 60;
const shownStory = { identity: "SEED-601#long-done", title: "Long done story" };
const older = makeMe.aLaunchRecord
  .executing(shownStory)
  .inClaudeSession({ sessionId: "older" })
  .launchedAt(minutesAgo(20 * day))
  .markedDoneAt(minutesAgo(19 * day))
  .please();
const newestTitle = "Brand new completion";
const newest = makeMe.aLaunchRecord
  .adHoc({ instruction: newestTitle, title: newestTitle })
  .inClaudeSession({ sessionId: "newest" })
  .launchedAt(minutesAgo(1))
  .markedDoneAt(minutesAgo(0))
  .please();

const open = adHocSessions("Open", 1, false);
const sessions = adHocSessions("Done", 65, true);
const titles = sessions.map(({ request }) => request.title);

// The sidebar with its list collapsed, beside a Recently done card whose
// older session the page has read.
async function mountCollapsed() {
  const machine = historyAnsweringMachine(
    makeMe.aMachineAnswer
      .observingOpen(...open)
      .observingUnavailable(older, ...sessions)
      .please(),
  );
  const { done, doneReads } = makeMe.aDoneCatalog
    .holding([
      makeMe.aDoneRecord
        .completed({ ...shownStory, completedAt: minutesAgo(1) })
        .please(),
    ])
    .please();
  const shown = await mountSessions(machine.machine, {
    done: { "open-dough": done },
    doneBodies: doneReads,
  });
  await expect.poll(() => heldSessions(shownStory.title).all()).toHaveLength(1);
  return {
    ...shown,
    machine,
    asked: () => machine.asks.at(-1)?.latest,
    words: () => shown.region.element().textContent,
  };
}

async function mountOpened() {
  const shown = await mountCollapsed();
  await shown.header.click();
  await expect.poll(shown.titles).toEqual(titles.slice(0, 20));
  return shown;
}

test("only the opened list asks for its rows and one batch more, and says they are being read until then", async () => {
  const {
    machine,
    header,
    asked,
    words,
    titles: rows,
  } = await mountCollapsed();
  expect(machine.asks.every(({ latest }) => latest === 0)).toBe(true);

  const settle = machine.hold();
  await header.click();
  await expect.poll(words).toContain("Reading sessions…");
  expect(words()).not.toContain("No sessions marked done");
  expect(rows()).toEqual([]);
  await expect.poll(asked).toBe(40);

  settle("answer");
  await expect.poll(rows).toEqual(titles.slice(0, 20));
  expect(words()).not.toContain("Reading sessions…");
});

test("a failed read keeps the opened list waiting beside the open sessions, and the next check lists its rows", async () => {
  pollOnDemand();
  const shown = await mountCollapsed();
  const settle = shown.machine.hold();
  await shown.header.click();
  await expect.poll(shown.asked).toBe(40);

  settle("fail");
  await expect.poll(shown.words).toContain("Reading sessions…");
  expect(shown.titles()).toEqual([]);
  expect(openSessionRow()?.textContent).toContain("Open 01");
  expect(heldSessions(shownStory.title).all()).toHaveLength(1);

  await expect
    .poll(() => {
      pollNow();
      return shown.titles();
    })
    .toEqual(titles.slice(0, 20));
});

test("the end shows the batch already read and asks for the next, which a further reach waits for", async () => {
  const shown = await mountOpened();
  await expect.poll(shown.asked).toBe(40);
  const settle = shown.machine.hold();
  shown.revealOlder();
  await expect.poll(shown.titles).toEqual(titles.slice(0, 40));
  await expect.poll(shown.asked).toBe(60);

  shown.revealOlder();
  await expect.poll(shown.words).toContain("Reading sessions…");
  expect(shown.titles()).toEqual(titles.slice(0, 40));

  settle("answer");
  await expect.poll(shown.titles).toEqual(titles.slice(0, 60));
  expect(shown.words()).not.toContain("Reading sessions…");
});

test("a newer completion keeps the oldest row reached", async () => {
  pollOnDemand();
  const shown = await mountOpened();
  await expect
    .poll(shown.titlesRevealingThrough(40))
    .toEqual(titles.slice(0, 40));

  shown.machine.answer(
    makeMe.aMachineAnswer
      .observingUnavailable(newest, older, ...sessions)
      .please(),
  );

  await expect
    .poll(() => {
      pollNow();
      return shown.titles();
    })
    .toEqual([newestTitle, ...titles.slice(0, 40)]);
});

test("a card's older session is listed only in its place, where the list ends", async () => {
  const shown = await mountOpened();
  const all = [...titles, shownStory.title];
  await expect.poll(shown.titlesRevealingThrough(all.length)).toEqual(all);

  shown.revealOlder();

  await expect.poll(shown.titles).toEqual(all);
  expect(shown.words()).not.toContain("Reading sessions…");
});
