// A saved story review change is announced to this server's review state
// changes (../../server/reviewStateChanges.ts) with the project's states,
// this server instance's identity and the next sequence; a change that
// cannot be saved announces nothing. Streaming them is in
// ../observation/authenticated-read-revision-stream-reviews.spec.ts.
import { chmodSync, mkdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { machineDashboardPath } from "../../server/machineHome.ts";
import { ReviewStateChanges } from "../../server/reviewStateChanges.ts";
import { changeReviewState } from "../../server/storyReviewStates.ts";
import type { StoryReviewStatesAnswer } from "../../src/storyReviewState.ts";
import {
  privateSettingsMachine,
  type PrivateSettingsMachine,
} from "../support/privateSettingsMachine.ts";

const identity = "SEED-331#explain-the-ci-pause";

let machine: PrivateSettingsMachine;
let changes: ReviewStateChanges;
let heard: { project: string; answer: StoryReviewStatesAnswer }[];
beforeEach(() => {
  machine = privateSettingsMachine();
  changes = new ReviewStateChanges();
  heard = [];
  changes.subscribe((project, answer) => heard.push({ project, answer }));
});
afterEach(() => {
  machine.close();
});

test("each saved review change announces its project's states in sequence", async () => {
  const reviewed = await changeReviewState(
    "open-dough",
    { identity, reviewed: true },
    changes,
  );
  const cleared = await changeReviewState(
    "open-dough",
    { identity, reviewed: false },
    changes,
  );

  expect(Object.keys(reviewed.stories)).toEqual([identity]);
  expect(reviewed.stories[identity]?.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  expect(reviewed).toMatchObject({
    serverInstance: cleared.serverInstance,
    sequence: 1,
  });
  expect(cleared).toMatchObject({ stories: {}, sequence: 2 });
  expect(heard).toEqual([
    { project: "open-dough", answer: reviewed },
    { project: "open-dough", answer: cleared },
  ]);
});

test("a review change that cannot be saved announces nothing", async () => {
  const dashboard = path.dirname(machineDashboardPath("states.json"));
  mkdirSync(dashboard, { recursive: true });
  chmodSync(dashboard, 0o500);
  try {
    await expect(
      changeReviewState("open-dough", { identity, reviewed: true }, changes),
    ).rejects.toThrow();
  } finally {
    chmodSync(dashboard, 0o700);
  }
  expect(heard).toEqual([]);
});
