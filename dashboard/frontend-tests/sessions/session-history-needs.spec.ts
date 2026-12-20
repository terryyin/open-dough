// The page's one collection of the Done history its views need
// (../../src/sessionHistoryNeeds.ts): what the next overview read names, and
// which stories the answer on hold has read.
import { expect, test, vi } from "vitest";
import {
  historyKeysLimit,
  storyHistoryKey,
  type SessionHistory,
} from "../../src/sessionHistory.ts";
import {
  collectedHistory,
  historyIn,
  holdsHistory,
  nextOverviewAsk,
  sessionHistoryNeeds,
} from "../../src/sessionHistoryNeeds.ts";

const stories = (...names: string[]): SessionHistory => ({
  keys: new Set(names.map((name) => storyHistoryKey("open-dough", name))),
  latest: 0,
});
const newest = (latest: number): SessionHistory => ({
  keys: new Set(),
  latest,
});

test("the needs of several views are one history: every story and the largest latest", () => {
  expect(
    collectedHistory([stories("a", "b"), newest(20), stories("b"), newest(40)]),
  ).toEqual({ ...stories("a", "b"), latest: 40 });
});

test("a history never names more keys than a read may carry", () => {
  const many = Array.from(new Array(historyKeysLimit + 5).keys(), String);
  expect(collectedHistory([stories(...many)]).keys.size).toBe(historyKeysLimit);
});

test("a needed story the held answer lacks is asked for without a held revision", () => {
  const needed = stories("a", "b");
  expect(
    nextOverviewAsk({ revision: "r1", history: stories("a") }, needed),
  ).toEqual({ revision: undefined, history: needed });
  expect(
    nextOverviewAsk({ revision: "r1", history: newest(20) }, newest(40)),
  ).toEqual({ revision: undefined, history: newest(40) });
});

test("a held read repeats the history of the answer it holds when less is needed", () => {
  const held = { revision: "r1", history: stories("a", "b") };
  expect(nextOverviewAsk(held, stories("a"))).toEqual(held);
  expect(holdsHistory(held.history, stories("a"))).toBe(true);
});

test("a story is read once an answer asked for it, or for every session, came", () => {
  expect(historyIn(undefined).ofStory("open-dough", "a")).toBe("reading");
  expect(historyIn(stories("b")).ofStory("open-dough", "a")).toBe("reading");
  expect(historyIn(stories("a")).ofStory("doughnut", "a")).toBe("reading");
  expect(historyIn(stories("a")).ofStory("open-dough", "a")).toBe("read");
  expect(historyIn("whole").ofStory("open-dough", "a")).toBe("read");
});

test("a reporting reference is named apart from a story of the same name", () => {
  expect(historyIn(stories("a")).ofReference("open-dough", "a")).toBe(
    "reading",
  );
});

test("needs stated together are told once, and a dropped need is told to nobody", async () => {
  const needs = sessionHistoryNeeds();
  const told = vi.fn();
  needs.listen(told);
  const dropA = needs.state(stories("a"));
  needs.state(stories("b"));
  await Promise.resolve();
  expect(told).toHaveBeenCalledTimes(1);
  expect(needs.collected()).toEqual(stories("a", "b"));

  dropA();
  await Promise.resolve();
  expect(told).toHaveBeenCalledTimes(1);
  expect(needs.collected()).toEqual(stories("b"));
});
