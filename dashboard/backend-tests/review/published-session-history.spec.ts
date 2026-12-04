import { renameSync } from "node:fs";
import { expect, test } from "vitest";
import { backlogPath } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { readSessionHistory } from "../../server/publishedSessionHistory.ts";
import {
  aConfiguredPrunedProject,
  readHistory,
} from "../support/prunedSessionHistoryCase.ts";

test("pages through first-parent removals and returns each expired record at its newest removal", async () => {
  const { origin, revisions, linked, standalone, older } =
    await aConfiguredPrunedProject();
  const revision = revisions.unrelated;
  const project = { repository: origin, backlogPath };
  const bounds = {
    signal: new AbortController().signal,
    now: new Date("2026-12-01T00:00:00Z"),
    batch: 1,
  };

  const first = await readSessionHistory(project, { revision }, bounds);
  expect(first).toEqual({
    pin: revision,
    sessions: [older],
    continuation: revisions.repruned,
  });
  const next = await readSessionHistory(
    project,
    { revision, after: revisions.repruned },
    bounds,
  );
  expect(next.pin).toBe(first.pin);
  expect(new Set(next.sessions)).toEqual(new Set([linked, standalone]));
  expect(next.continuation).toBe(revisions.pruned);
  const oldest = await readSessionHistory(
    project,
    { revision, after: revisions.pruned },
    bounds,
  );
  expect(oldest.sessions).toEqual([]);
});

test("confirms origin on first use and can continue from the same pin while origin is offline", async () => {
  const { origin, revisions, linked, standalone, older } =
    await aConfiguredPrunedProject();

  expect(await readHistory()).toMatchObject({
    kind: "answered",
    pin: revisions.unrelated,
    sessions: expect.arrayContaining([older, linked, standalone]) as unknown,
  });
  renameSync(origin, `${origin}-unreachable`);

  expect(await readHistory()).toMatchObject({
    kind: "answered",
    pin: revisions.unrelated,
    syncFailure: { problem: expect.any(String) as unknown },
  });
  expect(
    await readHistory({
      revision: revisions.unrelated,
      after: revisions.repruned,
    }),
  ).toMatchObject({
    kind: "answered",
    pin: revisions.unrelated,
    sessions: expect.arrayContaining([linked, standalone]) as unknown,
  });
});

test("distinguishes an empty pinned history from an unreadable one", async () => {
  const { revisions } = await aConfiguredPrunedProject();
  await readHistory();

  expect(
    await readHistory({
      revision: revisions["older pruned"],
      after: revisions["older pruned"],
    }),
  ).toEqual({ kind: "answered", pin: revisions["older pruned"], sessions: [] });
  expect(
    await readHistory({ revision: "c".repeat(40), after: revisions.pruned }),
  ).toEqual({ kind: "unavailable", reason: expect.any(String) as unknown });
});
