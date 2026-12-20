// The published-session listing admits only pinned revisions and the stories
// the request names as the browser spells them (../../src/sessionHistory.ts).
import { expect, test } from "vitest";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import {
  historyKeysLimit,
  sessionHistoryQuery,
  storyHistoryKey,
} from "../../src/sessionHistory.ts";

const revision = "a1".repeat(20);
const read = { kind: "published-sessions-at", revision } as const;

test("Given a listing request at an unpinned revision, when it is parsed, then it is refused", () => {
  expect(
    parseRequestedRead(
      new URLSearchParams([
        ["sessions", "published"],
        ["revision", "main"],
        ...sessionHistoryQuery({ keys: manyStories(1), latest: 0 }),
      ]),
    ),
  ).toMatchObject({ kind: "refused", status: 400 });
});

const namingStories = (keys: ReadonlySet<string>) =>
  parseRequestedRead(
    new URLSearchParams([
      ["sessions", "published"],
      ["revision", revision],
      ...sessionHistoryQuery({ keys, latest: 0 }),
    ]),
  );

const manyStories = (count: number) =>
  new Set(
    [...Array(count).keys()].map((index) =>
      storyHistoryKey("pygardon", `SEED-1#${String(index)}`),
    ),
  );

test("the most stories a read may name are admitted with its pinned revision", () => {
  const stories = manyStories(historyKeysLimit);
  expect(stories.size).toBe(historyKeysLimit);
  expect(namingStories(stories)).toEqual({ ...read, stories });
});

test("a read naming too many stories is refused", () => {
  expect(namingStories(manyStories(historyKeysLimit + 1))).toEqual({
    kind: "refused",
    status: 400,
    message: "A published session read names too many stories.",
  });
});

test("a listing request naming no story is refused", () => {
  expect(namingStories(new Set())).toEqual({
    kind: "refused",
    status: 400,
    message:
      "A published session read names only a pinned revision and its stories.",
  });
});

test.each([
  "history=",
  "history=short",
  "history=0000001,0000002",
  "history=0000001&history=0000002",
  "history=0000001&latest=20",
  "latest=20",
])("a listing request with %s is refused", (asked) => {
  expect(
    parseRequestedRead(
      new URLSearchParams(`sessions=published&revision=${revision}&${asked}`),
    ),
  ).toEqual({
    kind: "refused",
    status: 400,
    message:
      "A published session read names only a pinned revision and its stories.",
  });
});
