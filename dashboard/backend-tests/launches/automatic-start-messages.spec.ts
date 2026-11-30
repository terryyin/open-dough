// The inbox of held automatic starts: the server-owned observation saves each
// kept hold once (`../../server/automaticStartInbox.ts`) and the same-origin
// read answers it (`../../server/automaticStartMessages.ts`).
// Why a start is held: ./automatic-start-holds.spec.ts.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionPolicy } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-policy.mjs";
import {
  startNextStory,
  type AutomaticStartInputs,
} from "../../server/automaticStart.ts";
import { observeHeldStarts } from "../../server/automaticStartInbox.ts";
import {
  answerAutomaticStartMessages,
  machineAutomaticStartMessagesFile,
} from "../../server/automaticStartMessages.ts";
import type { BaseCiJudgment } from "../../server/baseCiNearest.ts";
import type { PublishedEntry } from "../../server/completionClosure.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import type { Acceptance, LaunchAttemptRecord } from "../../src/agentLaunch.ts";

const reportedAt = "2026-11-30T09:15:00.000Z";
const nextStory = "SEED-366#tell-the-developer-why-an-automatic-start-was-held";
const title = "Tell the developer why an automatic start was held";
const failedRevision = "6b81e1d886772961cb29ff71ab82a635d9c2b0b4";
const runUrl = "https://github.com/terryyin/open-dough/actions/runs/7";
const failedTrunk: BaseCiJudgment = {
  state: "failed",
  revision: failedRevision,
  subject: "Hold an automatic start on a failed trunk build",
  laterWithoutResult: 0,
  runUrl,
};
const passingTrunk: BaseCiJudgment = {
  state: "pass",
  revision: failedRevision,
  subject: "Hold an automatic start on a failed trunk build",
  laterWithoutResult: 0,
};
const sameOrigin = {
  method: "GET",
  host: "127.0.0.1:4173",
  origin: "http://127.0.0.1:4173",
};

let home: string;
let accepts: number;
let source: ReturnType<typeof makeMe.aPublishedSource.openDough.please>;

function reportingAttempt(): LaunchAttemptRecord {
  return makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest
        .executing({ identity: "SEED-366#continue-a-ready", title: "Continue" })
        .withPolicy(
          sessionPolicy({ tracking: "one-shot", landing: "auto-land" }),
        )
        .please(),
    )
    .acceptedAt(reportedAt)
    .withCompletion(
      makeMe.aCompletionReport
        .receivedAt(reportedAt)
        .namingNext(nextStory)
        .please(),
    )
    .please();
}

// Keeps a reporting execution naming the queued next story and evaluates it.
async function evaluated(
  setup: {
    enabled?: boolean;
    trunk?: BaseCiJudgment;
    backlog?: readonly PublishedEntry[];
    acceptance?: (request: { title: string }) => Promise<Acceptance>;
  } = {},
): Promise<LaunchAttemptRecord> {
  const attempt = reportingAttempt();
  await keepAttempt(attempt);
  const inputs: AutomaticStartInputs = {
    enabled: setup.enabled ?? true,
    source,
    accept(...[, request]) {
      accepts += 1;
      return (setup.acceptance ?? (() => Promise.reject(new Error("none"))))(
        request as { title: string },
      );
    },
    baseCi: () => Promise.resolve(setup.trunk ?? failedTrunk),
    backlog: () =>
      Promise.resolve(
        setup.backlog ?? [{ identity: nextStory, title, list: "Backlog list" }],
      ),
  };
  await startNextStory(attempt.id, inputs);
  return attempt;
}

const inbox = () =>
  answerAutomaticStartMessages(sameOrigin, machineAutomaticStartMessagesFile());

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-messages-"));
  vi.stubEnv("HOME", home);
  accepts = 0;
  source = makeMe.aPublishedSource.openDough.please();
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

test("a hold on the failed trunk build is one unread message naming the failed run", async () => {
  const reporting = await evaluated();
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
  const reporting = await evaluated();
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
  expect(
    await reopened.answerAutomaticStartMessages(sameOrigin, file),
  ).toMatchObject({ messages: [{ id: reporting.id, read: false }] });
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
    setup: {
      trunk: passingTrunk,
      acceptance: async (request: { title: string }) => {
        const started = makeMe.anAcceptedAttempt
          .requesting(
            makeMe.aLaunchRequest
              .executing({ identity: nextStory, title: request.title })
              .please(),
          )
          .acceptedAt(reportedAt)
          .please();
        await keepAttempt(started);
        return {
          kind: "accepted" as const,
          attempt: makeMe.anAttemptObservation
            .of(started)
            .owned(true)
            .running(true)
            .please(),
        };
      },
    },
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
  await evaluated();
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

test("a cross-origin read is refused", async () => {
  await expect(
    answerAutomaticStartMessages(
      { ...sameOrigin, origin: "https://elsewhere.example" },
      machineAutomaticStartMessagesFile(),
    ),
  ).rejects.toMatchObject({ status: 403 });
});
