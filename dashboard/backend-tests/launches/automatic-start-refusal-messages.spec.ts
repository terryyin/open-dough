// A started next execution its start script later refuses is saved in the
// held-start inbox (`../../server/automaticStartInbox.ts`) with the script's
// explanation, keyed by the reporting attempt and timed by the refusal.
// Immediate holds: ./automatic-start-messages.spec.ts.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterEach,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { startAfterReport } from "../../server/automaticStartAfterReport.ts";
import { observeHeldStarts } from "../../server/automaticStartInbox.ts";
import {
  automaticStartMessages,
  machineAutomaticStartMessagesFile,
} from "../../server/automaticStartMessages.ts";
import { keepAttempt } from "../../server/launchAttemptStore.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { refusal as refusalOf } from "../../server/startResult.ts";
import {
  configuredProject,
  mountProjectConfiguration,
} from "../../server/projectConfiguration.ts";
import {
  accepting,
  evaluated,
  nextExecution,
  nextStory,
  passingTrunk,
  refusedNextExecution,
  title,
} from "./heldStartEvaluation.ts";

const refusedAt = "2026-11-30T09:20:00.000Z";
// The start script's source refusal for a waiting supplier and recorded
// Not ready reasons, as the launch adapter words it.
const refusal = refusalOf({
  kind: "stopped",
  status: "source-refused",
  error:
    "execution is blocked by SEED-366#continue-split-stories-automatically; and published preparation is not-ready: Scope unresolved; Owner undecided",
});

let home: string;

const refused = () => refusedNextExecution(refusal, refusedAt);

const inbox = () => automaticStartMessages(machineAutomaticStartMessagesFile());
const observe = () => observeHeldStarts(machineAutomaticStartMessagesFile());

beforeEach(() => {
  // Observe after the refusal, while the settled attempt is still retained.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(refusedAt) + 60_000);
  home = mkdtempSync(path.join(tmpdir(), "automatic-start-refusal-"));
  vi.stubEnv("HOME", home);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  rmSync(home, { recursive: true, force: true });
});

test("a refusal after the start was accepted is one message naming the waited-for supplier and readiness reasons", async () => {
  const { reporting } = await evaluated({
    trunk: passingTrunk,
    acceptance: accepting(nextExecution()),
  });

  expect(await observe()).toEqual([]);
  expect(await inbox()).toEqual({ kind: "messages", messages: [] });

  await keepAttempt(refused());
  const saved = await observe();
  const replayed = await observe();

  expect(saved).toHaveLength(1);
  expect(replayed).toEqual([]);
  expect(await inbox()).toEqual({
    kind: "messages",
    messages: [
      {
        id: reporting.id,
        project: reporting.request.source,
        identity: nextStory,
        title,
        reason: "start refused",
        detail:
          "The story's published source cannot be started: execution is blocked by SEED-366#continue-split-stories-automatically; and published preparation is not-ready: Scope unresolved; Owner undecided. Nothing was launched.",
        heldAt: refusedAt,
        read: false,
      },
    ],
  });
});

test.each([
  {
    name: "the evaluation is kept before the refusal settles",
    settle: async () => {
      const evaluation = await evaluated({
        trunk: passingTrunk,
        acceptance: accepting(nextExecution()),
      });
      await keepAttempt(refused());
      return evaluation;
    },
  },
  {
    name: "the refusal settles before the evaluation is kept",
    settle: () =>
      evaluated({ trunk: passingTrunk, acceptance: accepting(refused()) }),
  },
])("$name: one entry", async ({ settle }) => {
  const { reporting } = await settle();

  await Promise.all([observe(), observe()]);

  const answer = await inbox();
  expect(answer).toMatchObject({
    messages: [
      { id: reporting.id, detail: refusal, heldAt: refusedAt, read: false },
    ],
  });
  expect(answer.kind === "messages" && answer.messages).toHaveLength(1);
});

test("a completion whose reporting attempt disappeared launches nothing and saves no message", async () => {
  onTestFinished(mountProjectConfiguration("production"));
  const report = makeMe.aCompletionSubmission
    .reportingFor({
      host: "claude",
      reference: "00000000-0000-4000-8000-0000000000d1",
    })
    .withOutcome("completed")
    .please();
  expect(configuredProject(report.source)).toBeDefined();
  let accepts = 0;
  const refresh = new ProjectRefresh();
  onTestFinished(() => refresh.close());

  await startAfterReport(
    report,
    "http://127.0.0.1:4173",
    () => {
      accepts += 1;
      return Promise.reject(new Error("no start expected"));
    },
    refresh,
  );
  await observe();

  expect(accepts).toBe(0);
  expect(await inbox()).toEqual({ kind: "messages", messages: [] });
});
