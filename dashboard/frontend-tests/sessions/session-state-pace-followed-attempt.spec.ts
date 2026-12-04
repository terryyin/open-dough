import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchAttemptRecord } from "../../src/agentLaunch.ts";
import type { MachineReadSource } from "../../src/machineReadSource.ts";
import type { MachineSessionsRead } from "../../src/machineSessionsRevision.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { controlledRevisionDelivery } from "../observation/revision-stream-delivery-supply.ts";
import {
  mountSessionCards,
  readyStory,
  workingSession,
} from "./session-card-mount.ts";
import { cardSession } from "./session-card-page.ts";

function attemptAnswer(
  attempt: LaunchAttemptRecord,
  change: number,
  running: boolean,
) {
  return makeMe.aMachineAnswer.answeringAttempts(
    makeMe.anAttemptObservation
      .of(attempt)
      .owned(true)
      .running(running)
      .afterChanges(change)
      .please(),
  );
}

test("a pace begins only once the read that a followed attempt's change asks for is answered", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const attempt = makeMe.anAcceptedAttempt.adHoc();
  const running = attempt.please();
  const finished = attempt
    .launched({ host: "claude", sessionId: "followed-attempt" })
    .settledAt("2026-01-01T00:00:05.000Z")
    .please();
  const working = workingSession(
    makeMe.aLaunchRecord.executing(readyStory).please(),
  );
  const initial = {
    ...attemptAnswer(running, 1, true).please(),
    revision: "running",
  };
  const settled = {
    ...attemptAnswer(finished, 2, false).observing(working).please(),
    revision: "settled",
  };
  let tellChange = () => {};
  let settleRead = () => {};
  const changed = new Promise<boolean>((resolve) => {
    tellChange = () => {
      resolve(true);
    };
  });
  const prompted = new Promise<MachineSessionsRead>((resolve) => {
    settleRead = () => {
      resolve(settled);
    };
  });
  // Each retried expect.poll or expect.element check moves fake timers on by
  // its interval, which can carry the clock past the pace under test; these
  // signals let the page answer in real time while the clock stands still.
  let followAttempt = () => {};
  const attemptFollowed = new Promise<void>((resolve) => {
    followAttempt = resolve;
  });
  let askChangeRead = () => {};
  const changeReadAsked = new Promise<void>((resolve) => {
    askChangeRead = resolve;
  });
  const waitForAttemptChange = vi.fn<MachineReadSource["waitForAttemptChange"]>(
    () => {
      followAttempt();
      return changed;
    },
  );
  const readTimes: number[] = [];
  const readSessionsSince = vi
    .fn<MachineReadSource["readSessionsSince"]>(() => {
      readTimes.push(Date.now());
      return Promise.resolve(settled);
    })
    .mockImplementationOnce(() => {
      readTimes.push(Date.now());
      return Promise.resolve(initial);
    })
    .mockImplementationOnce(() => {
      readTimes.push(Date.now());
      askChangeRead();
      return prompted;
    });
  await mountSessionCards({
    machineReads: { waitForAttemptChange, readSessionsSince },
  });
  await attemptFollowed;
  expect(waitForAttemptChange.mock.calls).toHaveLength(1);
  expect(waitForAttemptChange.mock.lastCall?.[0]).toEqual({
    id: running.id,
    changes: 1,
  });

  const opened = readTimes[0];
  if (opened === undefined) throw new Error("The initial read was not asked.");
  await vi.advanceTimersByTimeAsync(opened + checkIntervalMs - Date.now() - 1);
  expect(readTimes).toEqual([opened]);
  const changedAt = Date.now();
  tellChange();
  await changeReadAsked;
  expect(readTimes).toEqual([opened, changedAt]);

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(readTimes).toEqual([opened, changedAt]);
  const settledAt = Date.now();
  settleRead();
  while (cardSession().working.query() === null)
    await new Promise((painted) => requestAnimationFrame(painted));
  await cardSession().reads("Working");
  await vi.advanceTimersByTimeAsync(
    settledAt + checkIntervalMs - Date.now() - 1,
  );
  expect(readTimes).toEqual([opened, changedAt]);
  await vi.advanceTimersByTimeAsync(1);
  expect(readTimes).toEqual([opened, changedAt, settledAt + checkIntervalMs]);
});

test("a failed attempt wait retries while the session stream keeps the overview quiet", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const delivery = controlledRevisionDelivery();
  const attempt = makeMe.anAcceptedAttempt.adHoc().please();
  const initial = {
    ...attemptAnswer(attempt, 1, true).please(),
    revision: "running",
  };
  const waitForAttemptChange = vi
    .fn<MachineReadSource["waitForAttemptChange"]>()
    .mockResolvedValueOnce(undefined)
    .mockImplementation(() => new Promise(() => undefined));
  const machine = await mountSessionCards({
    reading: initial,
    machineReads: { waitForAttemptChange },
    subscribeRevision: delivery.subscribeRevision,
  });
  await expect.poll(() => waitForAttemptChange).toHaveBeenCalledTimes(1);
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  delivery.subscriptions[0]?.handlers.onSessionsRevision?.("running");
  // The overview takes the notice on a render before fake time moves on.
  await new Promise((painted) => requestAnimationFrame(painted));
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => waitForAttemptChange).toHaveBeenCalledTimes(2);
  expect(waitForAttemptChange.mock.lastCall?.[0]).toEqual({
    id: attempt.id,
    changes: 1,
  });
  expect(machine.readSessionsSince).toHaveBeenCalledTimes(1);
});

async function mountAttemptWaitRetry() {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const delivery = controlledRevisionDelivery();
  const attempt = makeMe.anAcceptedAttempt.adHoc().please();
  let failOldWait: () => void = () => {
    throw new Error("The old wait was not started.");
  };
  const oldWait = new Promise<undefined>((resolve) => {
    failOldWait = () => {
      resolve(undefined);
    };
  });
  const waitForAttemptChange = vi
    .fn<MachineReadSource["waitForAttemptChange"]>()
    .mockReturnValueOnce(oldWait)
    .mockImplementation(() => new Promise(() => undefined));
  const machine = await mountSessionCards({
    reading: {
      ...attemptAnswer(attempt, 1, true).please(),
      revision: "initial",
    },
    machineReads: { waitForAttemptChange },
    subscribeRevision: delivery.subscribeRevision,
  });
  await expect.poll(() => waitForAttemptChange).toHaveBeenCalledTimes(1);
  expect(waitForAttemptChange.mock.lastCall?.[0]).toEqual({
    id: attempt.id,
    changes: 1,
  });
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);

  async function observeNewerAttempt() {
    const working = workingSession(
      makeMe.aLaunchRecord.executing(readyStory).please(),
    );
    machine.answerWith({
      ...attemptAnswer(attempt, 2, true).observing(working).please(),
      revision: "newer",
    });
    delivery.subscriptions[0]?.handlers.onSessionsRevision?.("newer");
    await cardSession().reads("Working");
  }

  async function expectOnePromptWaitForNewerCounter() {
    await expect.poll(() => waitForAttemptChange).toHaveBeenCalledTimes(2);
    expect(waitForAttemptChange.mock.lastCall?.[0]).toEqual({
      id: attempt.id,
      changes: 2,
    });
    await vi.advanceTimersByTimeAsync(checkIntervalMs);
    expect(waitForAttemptChange).toHaveBeenCalledTimes(2);
    expect(machine.readSessionsSince).toHaveBeenCalledTimes(2);
  }

  return {
    failOldWait,
    observeNewerAttempt,
    expectOnePromptWaitForNewerCounter,
    waitForAttemptChange,
  };
}

test("a newer attempt counter skips the retry delay after the old wait fails", async () => {
  const retry = await mountAttemptWaitRetry();
  retry.failOldWait();
  await vi.advanceTimersByTimeAsync(0);

  await retry.observeNewerAttempt();
  await retry.expectOnePromptWaitForNewerCounter();
});

test("a newer attempt counter starts one prompt wait once the old request fails", async () => {
  const retry = await mountAttemptWaitRetry();
  await retry.observeNewerAttempt();
  expect(retry.waitForAttemptChange).toHaveBeenCalledTimes(1);

  retry.failOldWait();
  await retry.expectOnePromptWaitForNewerCounter();
});
