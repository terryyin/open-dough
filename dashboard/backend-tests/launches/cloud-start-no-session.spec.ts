// A cloud start whose session stayed unconfirmed blocks its story until the
// developer says that none started. Nothing is ever submitted again by itself,
// and every other attempt is left as it was.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { storyA } from "../../../Distribution/tests/support/queued-repository.mjs";
import { attemptWorker } from "../../server/launchAttemptWorker.ts";
import { keepAttempt, keptAttempts } from "../../server/launchAttemptStore.ts";
import { keepRecord } from "../../server/launchRecordStore.ts";
import {
  agentNoSessionEndpoint,
  type LaunchAttemptRecord,
} from "../../src/agentLaunch.ts";
import { cloudStart } from "../support/cloudStartCase.ts";
import { jsonPost, launchBoundary, source } from "./launchRefusalBoundary.ts";

const uncertain = {
  kind: "uncertain",
  reason: "timed-out",
  explanation: "No cloud session was confirmed.",
} as const;
const confirmed = { kind: "failed", reason: "no-session-confirmed" };

const cloudAttempt = (host: "claude" | "codex" = "claude") =>
  makeMe.anAcceptedAttempt.requesting(
    makeMe.aLaunchRequest
      .executing({ ...storyA, host })
      .inTheCloudAt("a".repeat(40))
      .please(),
  );
// A worker of a Dashboard that is gone.
const goneWorker = {
  pid: 2147483647,
  step: "launch",
  notedAt: "2026-01-01T00:00:00.000Z",
} as const;

type Machine = Awaited<ReturnType<typeof cloudStart>>;

test.each([
  {
    state: "unconfirmed",
    host: "claude",
    submitted: 1,
    leave: async ({ run, start, owner }: Machine) => {
      run.mockResolvedValueOnce(uncertain);
      expect(await start()).toMatchObject({ kind: "accepted" });
      await owner.drain();
    },
  },
  {
    state: "cut off by a stopped Dashboard",
    host: "codex",
    submitted: 0,
    leave: () =>
      keepAttempt(cloudAttempt("codex").workedBy(goneWorker).please()),
  },
] as const)(
  "a cloud start $state blocks its story until no session is confirmed",
  async ({ host, submitted, leave }) => {
    const machine = await cloudStart(undefined, host);
    const { owner, run, start } = machine;
    await leave(machine);
    const [left] = (await keptAttempts()) ?? [];
    const id = left?.id ?? "";

    for (const workflow of ["execution", "refinement"] as const)
      expect(await start(workflow)).toMatchObject({
        kind: "failed",
        reason: "already-starting",
        explanation: expect.stringContaining(
          "confirm that no session started, from Startup recovery",
        ) as string,
      });
    expect(await keptAttempts()).toEqual([left]);

    expect(await owner.confirmNoSession(source.id, id)).toMatchObject({
      kind: "settled",
      attempt: { id, running: false, outcome: confirmed },
    });
    expect(await keptAttempts()).toMatchObject([{ id, outcome: confirmed }]);
    expect(run).toHaveBeenCalledTimes(submitted);

    expect(await start("refinement")).toMatchObject({ kind: "accepted" });
    await owner.drain();
    expect(run).toHaveBeenCalledTimes(submitted + 1);
  },
);

test("a session this machine recorded is kept, whatever was confirmed", async () => {
  const { owner, start, run } = await cloudStart(undefined, "claude");
  const attempt = cloudAttempt().ended(uncertain).please();
  const record = makeMe.aLaunchRecord
    .executing({ ...storyA, source: source.id })
    .inClaudeSession({ cloud: "session_01WcuQCCCP82EvFCJZHhyfVK" })
    .launchedAt(attempt.acceptedAt)
    .please();
  await keepAttempt(attempt);
  await keepRecord(source.id, record, { reported: () => undefined });

  expect(await owner.confirmNoSession(source.id, attempt.id)).toMatchObject({
    kind: "settled",
    attempt: {
      outcome: {
        kind: "launched",
        session: { sessionId: record.session.sessionId },
      },
    },
  });
  expect(await start()).toMatchObject({ reason: "session-open" });
  expect(run).not.toHaveBeenCalled();
});

test.each<[string, LaunchAttemptRecord, string]>([
  [
    "a local start",
    makeMe.anAcceptedAttempt.executing(storyA).ended(uncertain).please(),
    "Only a cloud start",
  ],
  [
    "a start a live Dashboard still runs",
    cloudAttempt().workedBy(attemptWorker("launch")).please(),
    "already running",
  ],
  [
    "a start already settled",
    cloudAttempt()
      .ended({ kind: "failed", reason: "refused", explanation: "Refused." })
      .please(),
    "no longer needs reconciliation",
  ],
  [
    "a start whose session was accepted",
    cloudAttempt()
      .launched({ host: "claude", sessionId: "session_accepted" })
      .please(),
    "no longer needs reconciliation",
  ],
])("the boundary leaves %s as it was", async (...[, attempt, reason]) => {
  const boundary = launchBoundary();
  await keepAttempt(attempt);

  expect(
    await boundary.send(
      agentNoSessionEndpoint,
      jsonPost({ source: source.id, attempt: attempt.id }),
    ),
  ).toMatchObject({
    status: 200,
    body: {
      kind: "unresolved",
      explanation: expect.stringContaining(reason) as string,
    },
  });
  expect(await keptAttempts()).toEqual([attempt]);
});
