// Why the automatic start of a named next story was held, kept on the
// reporting attempt this machine keeps and read back from that store
// (`../../server/keptAutomaticStart.ts`).
// Starting it: ./automatic-start.spec.ts.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { sessionPolicy } from "../../../Distribution/src/skills/dough-execute-plan/scripts/session-policy.mjs";
import {
  startNextStory,
  type AutomaticStartInputs,
} from "../../server/automaticStart.ts";
import { keptAutomaticStart } from "../../server/keptAutomaticStart.ts";
import type { PublishedEntry } from "../../server/completionClosure.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import type { Acceptance, LaunchAttemptRecord } from "../../src/agentLaunch.ts";

const now = new Date().toISOString();
const nextStory = "SEED-366#tell-the-developer-why-an-automatic-start-was-held";
const title = "Tell the developer why an automatic start was held";
const policy = sessionPolicy({ tracking: "one-shot", landing: "auto-land" });
const refusal =
  "The story's published source cannot be started: published preparation is not-ready. Nothing was launched.";

let home: string;
let accepts: number;
let answer: () => Promise<Acceptance>;

const queued: readonly PublishedEntry[] = [
  { identity: nextStory, title, list: "Backlog list" },
];

function inputs(
  backlog: readonly PublishedEntry[] | undefined,
): AutomaticStartInputs {
  return {
    enabled: true,
    source: makeMe.aPublishedSource.openDough.please(),
    accept() {
      accepts += 1;
      return answer();
    },
    baseCi: () =>
      Promise.resolve({
        state: "pass",
        revision: "a0a916361ff0b6544eb7b5ab9e2dc56a51951d18",
        subject: "Name the next story on a completion report",
        laterWithoutResult: 0,
      }),
    backlog: () => Promise.resolve(backlog),
  };
}

// Keeps a reporting execution naming the next story and evaluates it once.
async function held(
  setup: {
    backlog?: readonly PublishedEntry[] | undefined;
  } = {},
) {
  const attempt: LaunchAttemptRecord = makeMe.anAcceptedAttempt
    .requesting(
      makeMe.aLaunchRequest
        .executing({ identity: "SEED-366#continue-a-ready", title: "Continue" })
        .withPolicy(policy)
        .please(),
    )
    .acceptedAt(now)
    .withCompletion(
      makeMe.aCompletionReport.receivedAt(now).namingNext(nextStory).please(),
    )
    .please();
  await keepAttempt(attempt);
  await startNextStory(
    attempt.id,
    inputs("backlog" in setup ? setup.backlog : queued),
  );
  const kept = (await keptAttempts()) ?? [];
  const reporting = kept.find((entry) => entry.id === attempt.id);
  return reporting && keptAutomaticStart(reporting, kept)?.outcome;
}

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-holds-"));
  vi.stubEnv("HOME", home);
  accepts = 0;
  answer = () => Promise.reject(new Error("unexpected acceptance"));
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

test.each([
  {
    name: "a story in Taken",
    backlog: [{ identity: nextStory, title, list: "Taken" }],
    detail: `${nextStory} is not in the published Backlog list.`,
  },
  {
    name: "a story absent from the backlog",
    backlog: [],
    detail: `${nextStory} is not in the published Backlog list.`,
  },
  {
    name: "an unreadable backlog",
    backlog: undefined,
    detail: "The published backlog could not be read.",
  },
])("$name holds the start as not queued", async ({ backlog, detail }) => {
  expect(await held({ backlog })).toEqual({
    state: "held",
    reason: "not queued",
    detail,
  });
  expect(accepts).toBe(0);
});

test.each<{ name: string; acceptance: () => Promise<Acceptance>; as: object }>([
  {
    name: "existing changes",
    acceptance: () =>
      Promise.resolve({
        kind: "existing-changes",
        paths: ["README.md"],
        count: 1,
        fingerprint: "0".repeat(64),
      }),
    as: {
      reason: "existing changes",
      detail: "The checkout has 1 uncommitted changes: README.md",
    },
  },
  {
    name: "a refused acceptance",
    acceptance: () =>
      Promise.resolve({
        kind: "failed",
        reason: "refused",
        explanation: "The host refused the launch.",
      }),
    as: { reason: "not accepted", detail: "The host refused the launch." },
  },
  {
    name: "a trunk build that changed before acceptance",
    acceptance: () =>
      Promise.resolve({
        kind: "base-ci",
        branch: "main",
        revision: "6b81e1d886772961cb29ff71ab82a635d9c2b0b4",
        subject: "Hold an automatic start on a failed trunk build",
        state: "failed",
        laterWithoutResult: 0,
      }),
    as: {
      reason: "trunk build unconfirmed",
      detail: "6b81e1d886772961cb29ff71ab82a635d9c2b0b4 failed",
    },
  },
  {
    name: "an acceptance that throws",
    acceptance: () => Promise.reject(new Error("store unwritable")),
    as: { reason: "start failed", detail: "store unwritable" },
  },
])("$name holds the start with its words", async ({ acceptance, as }) => {
  answer = acceptance;
  expect(await held()).toEqual({ state: "held", ...as });
  expect(accepts).toBe(1);
});

test("a started execution its start script refuses holds with that explanation", async () => {
  answer = () => {
    const started = makeMe.anAcceptedAttempt
      .requesting(
        makeMe.aLaunchRequest
          .executing({ identity: nextStory, title })
          .please(),
      )
      .acceptedAt(now)
      .ended({ kind: "failed", reason: "start-refused", explanation: refusal })
      .settledAt(now)
      .please();
    return keepAttempt(started).then(() => ({
      kind: "accepted",
      attempt: makeMe.anAttemptObservation
        .of(started)
        .owned(true)
        .running(false)
        .please(),
    }));
  };
  expect(await held()).toEqual({
    state: "held",
    reason: "start refused",
    detail: refusal,
  });
  expect(accepts).toBe(1);
});
