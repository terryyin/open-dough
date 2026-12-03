// The session history recovers records trunk pruned after expiry from the
// first-parent history of a confirmed pin, with their published metadata, a
// page at a time on the same pin, and answers unavailable with its reason.
import { renameSync } from "node:fs";
import { expect, onTestFinished, test } from "vitest";
import { backlogPath } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { materializeRepository } from "../../../Distribution/tests/support/repository-fixture.mjs";
import {
  readSessionHistory,
  type SessionHistoryAnswer,
} from "../../server/publishedSessionHistory.ts";
import { performPublishedSessionHistoryRead } from "../../server/publishedSessionHistoryRead.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import {
  aConfiguredPrunedProject,
  aPrunedTrunk,
  atItsPath,
  linked,
  live,
  misplaced,
  now,
  older,
  standalone,
} from "../support/prunedSessionHistoryCase.ts";

const history = (
  project: { repository: string; pin: string },
  options: {
    continuation?: string | undefined;
    batch?: number;
    outputLimit?: number;
  } = {},
) => {
  const { continuation, ...bounds } = options;
  return readSessionHistory(
    { repository: project.repository, backlogPath },
    {
      pin: project.pin,
      ...(continuation === undefined ? {} : { continuation }),
    },
    { signal: new AbortController().signal, now, ...bounds },
  );
};

const sessionsOf = (answer: SessionHistoryAnswer) => {
  if (answer.kind !== "answered") throw new Error("Expected an answer.");
  return answer.sessions;
};

// The session history the authenticated read boundary answers.
const boundaryRead = async (
  source: PublishedSource,
  params: Record<string, string>,
) => {
  const read = parseRequestedRead(
    new URLSearchParams({ sessions: "history", ...params }),
  );
  if (read.kind !== "published-session-history")
    throw new Error(`Expected a session history read: ${read.kind}`);
  const outcome = await performPublishedSessionHistoryRead(
    source,
    read,
    new ProjectRefresh(),
    new AbortController().signal,
    now,
  );
  if (outcome.kind !== "answered" || !("sessionHistory" in outcome.answer))
    throw new Error(`Expected a session history answer: ${outcome.kind}`);
  return outcome.answer.sessionHistory;
};

test("recovers records a merge pruned and a re-pruned record once, newest removal first", async () => {
  const trunk = await aPrunedTrunk();

  const sessions = sessionsOf(await history(trunk));

  expect(sessions[0]).toEqual(older);
  expect(sessions.slice(1)).toEqual(
    expect.arrayContaining([linked, standalone]),
  );
  expect(sessions.filter((s) => s.sessionId === older.sessionId)).toHaveLength(
    1,
  );
});

test("leaves out a record trunk still holds and a record at another UUID's path", async () => {
  const trunk = await aPrunedTrunk();

  const recovered = sessionsOf(await history(trunk)).map((s) => s.sessionId);

  expect(recovered).not.toContain(live.sessionId);
  expect(recovered).not.toContain(misplaced.sessionId);
});

test("continues page by page on the same pin, answering a re-pruned UUID only at its newest removal", async () => {
  const trunk = await aPrunedTrunk();
  const pages = [];
  let continuation: string | undefined;
  do {
    const page = await history(trunk, { batch: 1, continuation });
    if (page.kind !== "answered") throw new Error("Expected an answer.");
    expect(page.pin).toBe(trunk.pin);
    pages.push(new Set(page.sessions));
    continuation = page.continuation;
  } while (continuation !== undefined);

  expect(pages).toEqual([
    new Set([older]),
    new Set([linked, standalone]),
    new Set(),
    new Set(),
  ]);
});

test("a cancelled history read rejects instead of answering", async () => {
  const trunk = await aPrunedTrunk();
  const cancelled = new AbortController();
  cancelled.abort();

  await expect(
    readSessionHistory(
      { repository: trunk.repository, backlogPath },
      { pin: trunk.pin },
      { signal: cancelled.signal, now },
    ),
  ).rejects.toThrow();
});

test("answers an empty history when trunk pruned no session", async () => {
  const repository = await materializeRepository(
    makeMe.aRepository
      .withRevision("recorded", { files: atItsPath(live) })
      .please(),
  );
  onTestFinished(() => repository.cleanup());
  const pin = repository.revisions.recorded;

  expect(await history({ repository: repository.origin, pin })).toEqual({
    kind: "answered",
    pin,
    sessions: [],
  });
});

test("answers unavailable with its reason for an inaccessible pin", async () => {
  const trunk = await aPrunedTrunk();

  expect(await history({ ...trunk, pin: "c".repeat(40) })).toEqual({
    kind: "unavailable",
    reason: expect.any(String) as unknown,
  });
});

test("answers unavailable when a Git read exceeds its limit", async () => {
  const trunk = await aPrunedTrunk();

  expect(await history(trunk, { outputLimit: 16 })).toEqual({
    kind: "unavailable",
    reason: expect.stringMatching(/maxBuffer/) as unknown,
  });
});

test("a never-synced machine's first history page syncs and pins origin's confirmed trunk", async () => {
  const { revisions, source } = await aConfiguredPrunedProject();

  expect(await boundaryRead(source, {})).toEqual({
    kind: "answered",
    pin: revisions.unrelated,
    sessions: expect.arrayContaining([linked, standalone, older]) as unknown,
  });
});

test("a never-synced machine whose origin is unreachable answers unavailable with its reason", async () => {
  const { origin, source } = await aConfiguredPrunedProject();
  renameSync(origin, `${origin}-unreachable`);

  expect(await boundaryRead(source, {})).toEqual({
    kind: "unavailable",
    reason: expect.any(String) as unknown,
  });
});

test("a later page continues on its pin past the named removal", async () => {
  const { revisions, source } = await aConfiguredPrunedProject();
  await boundaryRead(source, {});

  expect(
    await boundaryRead(source, {
      revision: revisions.unrelated,
      after: revisions.repruned,
    }),
  ).toEqual({
    kind: "answered",
    pin: revisions.unrelated,
    sessions: expect.arrayContaining([linked, standalone]) as unknown,
  });
});

test("a page at a pin the Review repository lacks answers unavailable", async () => {
  const { revisions, source } = await aConfiguredPrunedProject();
  await boundaryRead(source, {});

  expect(
    await boundaryRead(source, {
      revision: "c".repeat(40),
      after: revisions.pruned,
    }),
  ).toEqual({
    kind: "unavailable",
    reason: expect.any(String) as unknown,
  });
});

test("an origin unreachable after a first sync answers the last confirmed pin with its sync failure", async () => {
  const { origin, revisions, source } = await aConfiguredPrunedProject();
  await boundaryRead(source, {});
  renameSync(origin, `${origin}-unreachable`);

  expect(await boundaryRead(source, {})).toEqual({
    kind: "answered",
    pin: revisions.unrelated,
    sessions: expect.arrayContaining([linked, standalone, older]) as unknown,
    syncFailure: {
      problem: expect.any(String) as unknown,
      lastSyncedAt: expect.any(String) as unknown,
    },
  });
});
