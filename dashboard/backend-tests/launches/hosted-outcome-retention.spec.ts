import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { withinRetention } from "../../server/launchRecordRetention.ts";

const story = { identity: "SEED-339#cloud", title: "Find cloud sessions" };
const launchedAt = "2026-11-01T00:00:00.000Z";
const now = Date.parse("2026-12-20T00:00:00.000Z");

const cloudLaunch = (sessionId: string) =>
  makeMe.aLaunchRecord
    .refining(story)
    .inCodexSession({ sessionId, location: "cloud" })
    .launchedAt(launchedAt);

test("retains cloud finishes for the same window as manual Done while keeping unconfirmed runs", () => {
  const expired = cloudLaunch("expired")
    .withHostedOutcome({
      outcome: "succeeded",
      observedAt: "2026-11-19T23:59:59.999Z",
    })
    .please();
  const atLimit = cloudLaunch("at-limit")
    .withHostedOutcome({
      outcome: "failed",
      observedAt: "2026-11-20T00:00:00.000Z",
    })
    .please();
  const manual = cloudLaunch("manually-kept")
    .withHostedOutcome({
      outcome: "succeeded",
      observedAt: "2026-11-19T23:59:59.999Z",
    })
    .markedDoneAt("2026-12-19T00:00:00.000Z")
    .please();
  const unknown = cloudLaunch("unknown").please();

  expect(withinRetention([expired, atLimit, manual, unknown], now)).toEqual([
    atLimit,
    manual,
    unknown,
  ]);
});
