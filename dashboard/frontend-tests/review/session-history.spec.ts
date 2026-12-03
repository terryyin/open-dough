// Session history in Review changes finds published session records pruned
// from the project's trunk by their close time, workflow, UUID and story,
// continues to older results on the pin its first page answered, and tells
// no results apart from an unavailable read. Nothing is read until the
// developer opens it.

import { expect, test } from "vitest";
import { userEvent, type Locator } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import {
  inertCiReads,
  mainPassed,
} from "../intent/intent-ci-status-fixtures.ts";
import { intentReadsPublishing } from "../intent/intent-revision-fixtures.ts";
import { mountBoardFrame } from "../navigation/board-frame-mount.ts";
import { boardWork } from "../navigation/board-work.ts";
import type {
  SessionHistoryAnswer,
  SessionHistoryPage,
} from "../../src/sessionHistoryReadSource.ts";
import {
  historicalSession,
  noPrunedSessions,
  olderSessions,
  openReviewChanges,
  openSessionHistory,
  sessionHistory,
  sessionHistoryEntry,
  syncNotice,
  tryAgain,
  unavailableHistory,
} from "./session-history-page.ts";

const pin = "c".repeat(40);
const continuation = "d".repeat(40);

// The history read boundary answering each page in turn, and the pages asked.
function historyAnswering(...answers: readonly SessionHistoryAnswer[]) {
  const asked: (SessionHistoryPage | undefined)[] = [];
  return {
    asked,
    sessionHistory: {
      readPage: (...[, page]: [unknown, SessionHistoryPage | undefined]) => {
        asked.push(page);
        const answer = answers[asked.length - 1];
        return answer === undefined
          ? Promise.reject(new Error("No further history page"))
          : Promise.resolve(answer);
      },
    },
  };
}

// A row shows each published detail as its own line.
async function expectFacts(row: Locator, facts: readonly string[]) {
  for (const fact of facts)
    await expect.element(row.getByText(fact, { exact: true })).toBeVisible();
}

async function mountReview(
  history: ReturnType<typeof historyAnswering>,
  viewport = { width: 1000, height: 700 },
) {
  await mountBoardFrame(
    boardWork([], { revision: "b".repeat(40) }),
    viewport,
    "stories",
    {},
    {
      intentReads: intentReadsPublishing(
        makeMe.anIntentLocationsAnswer.please(),
        {},
      ),
      ci: inertCiReads({ readStatus: () => Promise.resolve(mainPassed) }),
      sessionHistory: history.sessionHistory,
    },
  );
}

test("Session history lists pruned sessions with their published details and continues to older ones", async () => {
  const linked = makeMe.aSessionRecord
    .forExecutionOf("SEED-1#linked-story")
    .closedAt("2026-09-01T10:00:00.000Z")
    .please();
  const older = makeMe.aSessionRecord
    .closedAt("2026-08-01T10:00:00.000Z")
    .please();
  const history = historyAnswering(
    { kind: "answered", pin, sessions: [linked], continuation },
    { kind: "answered", pin, sessions: [older] },
  );
  await mountReview(history);
  await openReviewChanges();
  expect(history.asked).toEqual([]);

  await openSessionHistory();
  const row = historicalSession(linked.sessionId);
  await expectFacts(row, [
    linked.sessionId,
    "Execution",
    "SEED-1#linked-story",
    `Closed ${linked.closedAt}`,
  ]);
  expect(history.asked).toEqual([undefined]);

  await olderSessions.click();
  const olderRow = historicalSession(older.sessionId);
  await expectFacts(olderRow, [
    older.sessionId,
    "Ad hoc",
    `Closed ${older.closedAt}`,
  ]);
  await expect.element(olderRow.getByText("SEED-1")).not.toBeInTheDocument();
  await expect.element(row).toBeVisible();
  await expect.element(olderSessions).not.toBeInTheDocument();
  expect(history.asked).toEqual([
    undefined,
    { revision: pin, after: continuation },
  ]);
});

test("Session history tells no results apart from an unavailable read, which Try again reads again", async () => {
  const history = historyAnswering(
    { kind: "unavailable", reason: "origin's main could not be verified" },
    { kind: "answered", pin, sessions: [] },
  );
  await mountReview(history);
  await openReviewChanges();
  await openSessionHistory();

  await expect
    .element(
      unavailableHistory.getByText("origin's main could not be verified", {
        exact: true,
      }),
    )
    .toBeVisible();
  await expect.element(noPrunedSessions).not.toBeInTheDocument();

  await tryAgain.click();
  await expect.element(noPrunedSessions).toBeVisible();
  await expect.element(unavailableHistory).not.toBeInTheDocument();
  await expect.element(olderSessions).not.toBeInTheDocument();
  expect(history.asked).toEqual([undefined, undefined]);
});

test("a page the last confirmation answered during a failed sync shows the review sync notice beside its rows", async () => {
  const kept = makeMe.aSessionRecord.please();
  const history = historyAnswering({
    kind: "answered",
    pin,
    sessions: [kept],
    syncFailure: {
      problem: "origin unreachable",
      lastSyncedAt: "2026-12-01T10:00:00.000Z",
    },
  });
  await mountReview(history);
  await openReviewChanges();
  await openSessionHistory();

  await expect.element(historicalSession(kept.sessionId)).toBeVisible();
  await expect.element(syncNotice("origin unreachable")).toBeVisible();
});

test("opened at 400% zoom, Session history scrolls no page sideways and its rows and controls stay reachable", async () => {
  const sessions = [1, 2, 3].map((day) =>
    makeMe.aSessionRecord
      .forExecutionOf(`SEED-${String(day)}#a-story-with-a-long-identity-name`)
      .closedAt(`2026-08-0${String(day)}T10:00:00.000Z`)
      .please(),
  );
  const history = historyAnswering({
    kind: "answered",
    pin,
    sessions,
    continuation,
  });
  // A 1280px desktop at 400% zoom has 320px of layout width.
  await mountReview(history, { width: 320, height: 256 });
  await openReviewChanges();
  await openSessionHistory();

  for (const { sessionId } of sessions) {
    const row = historicalSession(sessionId);
    row.element().scrollIntoView({ block: "nearest", inline: "nearest" });
    await expect.element(row).toBeInViewport();
  }
  olderSessions
    .element()
    .scrollIntoView({ block: "nearest", inline: "nearest" });
  await expect.element(olderSessions).toBeInViewport();
  expect(
    document.documentElement.scrollWidth,
    "the page does not scroll sideways",
  ).toBe(document.documentElement.clientWidth);
  const region = sessionHistory.element();
  expect(region.scrollWidth, "the history does not overflow sideways").toBe(
    region.clientWidth,
  );
  (sessionHistoryEntry.element() as HTMLElement).focus();
  await userEvent.tab();
  await expect.element(olderSessions).toHaveFocus();
});
