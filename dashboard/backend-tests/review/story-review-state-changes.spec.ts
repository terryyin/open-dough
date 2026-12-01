// A review change that cannot be saved announces nothing to this server's
// review state listeners (../../server/reviewStateChanges.ts).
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
