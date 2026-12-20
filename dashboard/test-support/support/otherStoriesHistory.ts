// The finished work of stories no Board card shows: Done sessions this machine
// keeps and records the project published, one of each a story, each with its
// own ids as real ones have.

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { LaunchRecord } from "../../src/agentLaunch.ts";
import { commitOf, indices, uuidOf } from "./sessionsReplayValues.ts";

const minute = 60_000;
const otherStory = (index: number) => `SEED-901#other-${String(index)}`;

// `count` Done sessions launched an hour apart, the latest 30 hours before
// `openedAt`.
export const otherStoriesDoneSessions = (
  count: number,
  openedAt: number,
): LaunchRecord[] =>
  indices(count).map((index) => {
    const launchedAt = openedAt - (index + 30) * 60 * minute;
    return makeMe.aLaunchRecord
      .executing({
        identity: otherStory(index),
        title: `Other story ${String(index + 1)}`,
      })
      .inClaudeSession({ sessionId: uuidOf(`other-${String(index)}`) })
      .launchedAt(new Date(launchedAt).toISOString())
      .markedDoneAt(new Date(launchedAt + 30 * minute).toISOString())
      .please();
  });

// `count` published records, each naming its own commits.
export const otherStoriesPublishedRecords = (count: number, closedAt: string) =>
  indices(count).map((index) =>
    makeMe.aSessionRecord
      .identifiedBy(uuidOf(`other-published-${String(index)}`))
      .forExecutionOf(otherStory(index))
      .closedAt(closedAt)
      .closing({
        base: commitOf(`base-${String(index)}`),
        candidate: commitOf(`candidate-${String(index)}`),
      })
      .please(),
  );
