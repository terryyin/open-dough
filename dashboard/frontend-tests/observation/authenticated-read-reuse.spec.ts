import { afterEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { readFileOnBranch } from "../../src/authenticatedBranchRead.ts";
import { readPublishedSnapshot } from "../../src/authenticatedRead.ts";
import { boardBase, boardContent } from "../../src/boardTransfer.ts";
import { listPublishedSessionsAt } from "../../src/publishedSessions.ts";
import { storyHistoryKey } from "../../src/sessionHistory.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const source = makeMe.aPublishedSource.openDough.please();
const other = makeMe.aPublishedSource.pygardon.please();
const signal = new AbortController().signal;
const naming = (...stories: readonly string[]) =>
  new Set(stories.map((story) => storyHistoryKey("open-dough", story)));
const shownStories = naming("SEED-1#shown", "SEED-2#shown");
const first = "1".repeat(40);
const next = "2".repeat(40);
const base = "a".repeat(64);
const target = "b".repeat(64);

const listing =
  (project: typeof source, stories = shownStories) =>
  (revision: string, signal: AbortSignal) =>
    listPublishedSessionsAt(project, revision, stories, signal);

function served(...answers: [string, unknown][]) {
  const fetched = vi.spyOn(globalThis, "fetch");
  for (const [id, body] of answers)
    fetched.mockResolvedValueOnce(
      Response.json(body, { headers: { [boardContent]: id } }),
    );
  return () =>
    fetched.mock.calls.map(([, init]) =>
      new Headers(init?.headers).get(boardBase),
    );
}

test("a listing can reorder, remove and insert sessions and continue from the resulting order", async () => {
  const a = makeMe.aSessionRecord.please();
  const b = makeMe.aSessionRecord.please();
  const c = makeMe.aSessionRecord.please();
  const d = makeMe.aSessionRecord.please();
  const sent = served(
    [base, { revision: first, sessions: [a, b, c] }],
    [target, { revision: next, base, count: 3, order: [[2, 1], d, [0, 1]] }],
    [target, { revision: next, base: target }],
  );
  const read = listing(source);
  await read(first, signal);
  await expect(read(next, signal)).resolves.toEqual([c, d, a]);
  await expect(read(next, signal)).resolves.toEqual([c, d, a]);
  expect(sent().slice(1)).toEqual([base, target]);
});

test("a held answer for some stories continues at a newer revision, and is no base for other stories", async () => {
  const a = makeMe.aSessionRecord.please();
  const b = makeMe.aSessionRecord.please();
  const sent = served(
    [base, { revision: first, sessions: [a] }],
    [base, { revision: next, base }],
    [target, { revision: next, sessions: [a, b] }],
    [target, { revision: next, base: target }],
    [base, { revision: next, base }],
  );
  const shown = listing(source, naming("SEED-3#card"));
  const further = listing(source, naming("SEED-3#card", "SEED-4#older"));
  await shown(first, signal);
  await expect(shown(next, signal)).resolves.toEqual([a]);
  await expect(further(next, signal)).resolves.toEqual([a, b]);
  await expect(further(next, signal)).resolves.toEqual([a, b]);
  await expect(shown(next, signal)).resolves.toEqual([a]);
  expect(sent()).toEqual([null, base, null, target, base]);
});

test.each([
  { problem: "out of bounds", order: [[0, 2]] },
  {
    problem: "overlap",
    order: [
      [0, 1],
      [0, 1],
    ],
  },
  { problem: "incomplete", order: [[0, 1]] },
  { problem: "unknown record", order: [[0, 1], {}] },
])(
  "an $problem session edit recovers with a full request",
  async ({ order }) => {
    const a = makeMe.aSessionRecord.please();
    const b = makeMe.aSessionRecord.please();
    const sent = served(
      [base, { revision: first, sessions: [a] }],
      [target, { revision: next, base, count: 2, order }],
      [target, { revision: next, sessions: [a, b] }],
    );
    const read = listing(source);
    await read(first, signal);
    await expect(read(next, signal)).resolves.toEqual([a, b]);
    expect(sent().slice(1)).toEqual([base, null]);
  },
);

test("a malformed full listing cannot become a baseline for the next read", async () => {
  const sent = served(
    [base, { revision: first, sessions: [{}] }],
    [base, { revision: first, sessions: [] }],
  );
  const read = listing(other);
  await expect(read(first, signal)).rejects.toThrow("shape");
  await expect(read(first, signal)).resolves.toEqual([]);
  expect(sent()).toEqual([null, null]);
});

test("an answer at the same head is reusable only for the original project and branch", async () => {
  const path = ".planning/slice-plans/001-task/PLAN.md";
  const branch = "story/one";
  const head = "3".repeat(40);
  const moved = "4".repeat(40);
  const sent = served(
    [base, { revision: head, path, text: "One" }],
    [base, { revision: head, base }],
    [target, { revision: head, path, text: "Other" }],
    [target, { revision: moved, path, text: "Moved" }],
  );
  await readFileOnBranch(source, path, first, { branch, head }, signal);
  await expect(
    readFileOnBranch(source, path, next, { branch, head }, signal),
  ).resolves.toBe("One");
  await expect(
    readFileOnBranch(other, path, next, { branch, head }, signal),
  ).resolves.toBe("Other");
  await expect(
    readFileOnBranch(source, path, next, { branch, head: moved }, signal),
  ).resolves.toBe("Moved");
  expect(sent()).toEqual([null, base, null, null]);
});

test("only the current verification metadata accompanies reused membership", async () => {
  const sent = served(
    [
      base,
      {
        revision: first,
        backlog: "One",
        unrecorded: true,
        askedAt: "2026-01-01T00:00:00Z",
      },
    ],
    [base, { revision: next, base }],
    [base, { revision: next, base, askedAt: "2026-01-02T00:00:00Z" }],
  );
  await readPublishedSnapshot(source, signal);
  const pinned = await readPublishedSnapshot(source, signal, next);
  expect(pinned.askedAt).toBeUndefined();
  expect(pinned.unrecorded).toBeUndefined();
  await expect(
    readPublishedSnapshot(source, signal, undefined, true),
  ).resolves.toEqual({
    revision: next,
    backlog: "One",
    askedAt: "2026-01-02T00:00:00Z",
  });
  expect(sent()).toEqual([null, base, base]);
});

test("a cancelled refresh cannot replace the Board’s last accepted baseline", async () => {
  const sent = served(
    [base, { revision: first, backlog: "One" }],
    [target, { revision: next, backlog: "Two" }],
    [base, { revision: first, base }],
  );
  await readPublishedSnapshot(other, signal);
  const refresh = new AbortController();
  const pending = readPublishedSnapshot(other, refresh.signal);
  refresh.abort();
  await pending;
  await expect(readPublishedSnapshot(other, signal)).resolves.toMatchObject({
    backlog: "One",
  });
  expect(sent()).toEqual([null, base, base]);
});
