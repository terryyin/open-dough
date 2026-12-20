// What the browser's overview read sends for the Done history it names
// (../../src/machineSessionsReads.ts), and which held answer it asks changes
// to (../../src/machineOverviewSnapshot.ts).
import { afterEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { readMachineSessionsSince } from "../../src/machineSessionsReads.ts";
import { sessionsChangesHeader } from "../../src/machineSessionsRevision.ts";
import {
  sessionHistoryFrom,
  storyHistoryKey,
  type SessionHistory,
} from "../../src/sessionHistory.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

const historyOf = (...stories: string[]): SessionHistory => ({
  keys: new Set(stories.map((story) => storyHistoryKey("open-dough", story))),
  latest: 20,
});

test("a read carries the history it names, and asks changes only to the answer held for that history", async () => {
  const revision = "named-history";
  const answer = { ...makeMe.aMachineAnswer.please(), revision };
  const fetched = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json(answer)),
  );
  vi.stubGlobal("fetch", fetched);
  const read = async (held: string | undefined, history?: SessionHistory) => {
    await readMachineSessionsSince(
      held,
      undefined,
      history === undefined ? undefined : { history },
    );
    const [url, init] = fetched.mock.lastCall ?? [];
    if (typeof url !== "string") throw new Error("No read was sent.");
    return {
      named: sessionHistoryFrom(new URL(url, location.href).searchParams),
      changes: new Headers(init?.headers).has(sessionsChangesHeader),
    };
  };
  const first = historyOf("a");
  const other = historyOf("a", "b");

  expect(await read(undefined)).toEqual({ named: undefined, changes: false });
  expect(await read(undefined, first)).toEqual({
    named: first,
    changes: false,
  });
  expect(await read(revision, first)).toEqual({ named: first, changes: true });
  expect(await read(revision, other)).toEqual({ named: other, changes: false });
});
