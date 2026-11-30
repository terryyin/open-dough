// The inbox of held automatic starts: the server-owned observation saves each
// kept hold once (`../../server/automaticStartInbox.ts`) and the typed read
// answers it (`../../server/automaticStartMessages.ts`), admitted only from
// this dashboard's own page on the launch boundary.
// Why a start is held: ./automatic-start-holds.spec.ts.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { observeHeldStarts } from "../../server/automaticStartInbox.ts";
import {
  automaticStartMessages,
  machineAutomaticStartMessagesFile,
} from "../../server/automaticStartMessages.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import type { Acceptance } from "../../src/agentLaunch.ts";
import { automaticStartMessagesEndpoint } from "../../src/automaticStartMessage.ts";
import {
  accepting,
  evaluated,
  failedRevision,
  nextExecution,
  nextStory,
  passingTrunk,
  reportingAttempt,
  runUrl,
  title,
} from "./heldStartEvaluation.ts";
import { host, launchBoundary } from "./launchRefusalBoundary.ts";

let home: string;

const inbox = () => automaticStartMessages(machineAutomaticStartMessagesFile());

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-messages-"));
  vi.stubEnv("HOME", home);
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

test("a hold on the failed trunk build is one unread message naming the failed run", async () => {
  const { reporting, accepts } = await evaluated();
  const [evaluation] = (await keptAttempts()) ?? [];

  await observeHeldStarts(machineAutomaticStartMessagesFile());

  expect(await inbox()).toEqual({
    kind: "messages",
    messages: [
      {
        id: reporting.id,
        project: reporting.request.source,
        identity: nextStory,
        title,
        reason: "trunk build failed",
        detail: `${failedRevision} ${runUrl}`,
        heldAt: evaluation?.automaticStart?.evaluatedAt,
        read: false,
      },
    ],
  });
  expect(accepts).toBe(0);
});

test("replayed and racing observations save the hold once", async () => {
  await evaluated();
  const file = machineAutomaticStartMessagesFile();

  const raced = await Promise.all([
    observeHeldStarts(file),
    observeHeldStarts(file),
  ]);
  const replayed = await observeHeldStarts(file);

  expect(raced.flat()).toHaveLength(1);
  expect(replayed).toEqual([]);
  expect(await inbox()).toMatchObject({
    messages: [{ identity: nextStory }],
  });
});

test("the message survives expiry of its launch attempt and a reopened store", async () => {
  const { reporting } = await evaluated();
  const file = machineAutomaticStartMessagesFile();
  await observeHeldStarts(file);
  // Kept evidence and the evaluation merge in; only the settlement expires.
  await keepAttempt({ ...reporting, settledAt: "2026-01-01T00:00:00.000Z" });
  // The next write, keeping another launch, drops the expired attempt.
  await keepAttempt(
    makeMe.anAcceptedAttempt
      .executing({ identity: "SEED-366#another", title: "Another" })
      .withId("00000000-0000-4000-8000-0000000000b2")
      .please(),
  );

  expect(await keptAttempts()).not.toContainEqual(
    expect.objectContaining({ id: reporting.id }),
  );
  expect(await observeHeldStarts(file)).toEqual([]);
  vi.resetModules();
  const reopened = await import("../../server/automaticStartMessages.ts");
  expect(await reopened.automaticStartMessages(file)).toMatchObject({
    messages: [{ id: reporting.id, read: false }],
  });
});

test.each([
  {
    name: "a story no longer queued",
    setup: { backlog: [{ identity: nextStory, title, list: "Taken" }] },
    message: {
      title: nextStory,
      reason: "not queued",
      detail: `${nextStory} is not in the published Backlog list.`,
    },
  },
  {
    name: "a checkout with existing changes",
    setup: {
      trunk: passingTrunk,
      acceptance: () =>
        Promise.resolve<Acceptance>({
          kind: "existing-changes",
          paths: ["README.md"],
          count: 1,
          fingerprint: "0".repeat(64),
        }),
    },
    message: {
      title,
      reason: "existing changes",
      detail: "The checkout has 1 uncommitted changes: README.md",
    },
  },
])("$name is saved with the hold's own detail", async ({ setup, message }) => {
  await evaluated(setup);

  await observeHeldStarts(machineAutomaticStartMessagesFile());

  expect(await inbox()).toMatchObject({
    messages: [{ identity: nextStory, read: false, ...message }],
  });
});

test.each([
  {
    name: "a started execution",
    setup: { trunk: passingTrunk, acceptance: accepting(nextExecution()) },
  },
  { name: "automatic starts off", setup: { enabled: false } },
])("$name saves no message", async ({ setup }) => {
  await evaluated(setup);

  expect(await observeHeldStarts(machineAutomaticStartMessagesFile())).toEqual(
    [],
  );
  expect(await inbox()).toEqual({ kind: "messages", messages: [] });
});

test("a completion not yet evaluated saves no message", async () => {
  await keepAttempt(reportingAttempt());

  await observeHeldStarts(machineAutomaticStartMessagesFile());

  expect(await inbox()).toEqual({ kind: "messages", messages: [] });
});

test("a failed write is retried at the next observation without starting anything", async () => {
  const { accepts } = await evaluated();
  const file = machineAutomaticStartMessagesFile();
  mkdirSync(path.dirname(file), { recursive: true });
  mkdirSync(file);

  await expect(observeHeldStarts(file)).rejects.toThrow();
  rmSync(file, { recursive: true });

  expect(await observeHeldStarts(file)).toHaveLength(1);
  expect(accepts).toBe(0);
});

test("an unreadable inbox is answered as unreadable", async () => {
  const file = machineAutomaticStartMessagesFile();
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, "{broken");

  expect(await inbox()).toEqual({ kind: "unreadable" });
});

test("the launch boundary answers the inbox read from this dashboard and refuses it from another site", async () => {
  const boundary = launchBoundary();
  expect(await boundary.send(automaticStartMessagesEndpoint)).toEqual({
    status: 200,
    body: { kind: "messages", messages: [] },
  });
  await boundary.expectRefusal(automaticStartMessagesEndpoint, 403, {
    headers: { host, origin: "https://elsewhere.example" },
  });
});
