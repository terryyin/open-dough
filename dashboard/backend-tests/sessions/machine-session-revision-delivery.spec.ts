import { EventEmitter, once } from "node:events";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { noHistory } from "../../src/sessionHistory.ts";
import {
  MachineSessionObservation,
  type MachineSessionsReading,
} from "../../server/machineSessionObservation.ts";
import { machineSessionsReadSchema } from "../../src/machineSessionsRevision.ts";

const alertPaceMs = 4_000;
const reuseMs = 500;
const waitMs = 30_000;
const story = { identity: "SEED-001#live", title: "See a running session" };
const kept = makeMe.aLaunchRecord
  .executing(story)
  .inCodexSession({ sessionId: "live-session" })
  .please();

function observedSession(activity: "working" | "waiting") {
  return makeMe.anObservedLaunch
    .of(kept)
    .withSessionState(makeMe.aSessionState.loaded(activity).please())
    .please();
}

function machine(
  read: () => Promise<MachineSessionsReading>,
  inputs: () => Promise<readonly unknown[]> = () =>
    Promise.resolve(["open-dough", "other-configured-project"]),
) {
  vi.stubEnv("DOUGH_ALERT_CHECK_MS", String(alertPaceMs));
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  const observation = new MachineSessionObservation(read, inputs, {
    waitMs,
    reuseMs,
  });
  const outside = new AbortController();
  onTestFinished(() => {
    observation.closeRevisionDelivery();
    outside.abort();
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });
  return {
    peer() {
      const controller = new AbortController();
      const notices: string[] = [];
      observation.subscribeRevision(controller.signal, (revision) => {
        notices.push(revision);
      });
      return {
        notices,
        leave: () => {
          controller.abort();
        },
      };
    },
    close: () => {
      observation.closeRevisionDelivery();
    },
    alertSample: () => observation.machineSessions(outside.signal),
    async overview(held?: string) {
      const reply = await observation.answerFor(
        { audience: "overview", history: noHistory, held, fresh: false },
        outside.signal,
      );
      return machineSessionsReadSchema.parse(JSON.parse(reply.serialized));
    },
  };
}

test("two viewers and the HTTP overview share each revision with paced confirmations on quiet samples", async () => {
  let record = observedSession("working");
  const read = vi.fn(() =>
    Promise.resolve(makeMe.aMachineAnswer.observing(record).please()),
  );
  const sessions = machine(read);
  const first = sessions.peer();
  const second = sessions.peer();
  const initial = await sessions.overview();
  const initialRevision = initial.revision;
  expect(initialRevision).toBeTruthy();
  expect(first.notices).toEqual([initialRevision]);
  expect(second.notices).toEqual([initialRevision]);
  expect(read).toHaveBeenCalledTimes(1);

  // The alert observer keeps pace. Its samples are sufficient for both
  // viewers, but an unchanged sample is only occasionally confirmed.
  for (let sample = 1; sample <= 4; sample += 1) {
    await vi.advanceTimersByTimeAsync(alertPaceMs);
    await sessions.alertSample();
    expect(read).toHaveBeenCalledTimes(sample + 1);
    if (sample < 4) expect(second.notices).toEqual([initialRevision]);
  }
  expect(first.notices).toEqual([initialRevision, initialRevision]);
  expect(second.notices).toEqual(first.notices);

  first.leave();
  record = observedSession("waiting");
  // Alert processing misses its turn. The surviving viewer has one
  // shared fallback demand, and the conditional HTTP read reuses it.
  await vi.advanceTimersByTimeAsync(alertPaceMs + reuseMs);
  const changed = await sessions.overview(initialRevision);
  expect(changed).toMatchObject({
    records: [{ sessionState: { activity: "waiting" } }],
  });
  expect(changed.revision).not.toBe(initialRevision);
  expect(second.notices).toEqual([
    initialRevision,
    initialRevision,
    changed.revision,
  ]);
  expect(first.notices).toEqual([initialRevision, initialRevision]);
  expect(read).toHaveBeenCalledTimes(6);

  second.leave();
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(3 * alertPaceMs);
  expect(read).toHaveBeenCalledTimes(6);
});

test.each(["last viewer leaves", "server closes"] as const)(
  "%s releases its held subscription wait while the overview read still settles",
  async (ending) => {
    const held = new EventEmitter();
    const read = vi.fn(async () => {
      await once(held, "release");
      return makeMe.aMachineAnswer
        .observing(observedSession("working"))
        .please();
    });
    const sessions = machine(read);
    const first = sessions.peer();
    const second = sessions.peer();
    const overview = sessions.overview();
    try {
      await vi.advanceTimersByTimeAsync(0);
      expect(read).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(2);
      first.leave();
      expect(vi.getTimerCount()).toBe(2);
      if (ending === "server closes") sessions.close();
      else second.leave();
      expect(vi.getTimerCount()).toBe(1);
    } finally {
      held.emit("release");
    }
    expect(await overview).toMatchObject({
      records: [{ sessionState: { activity: "working" } }],
    });
    expect(first.notices).toEqual([]);
    expect(second.notices).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  },
);

test("a departing last viewer cannot start a native sample after held inputs resolve", async () => {
  const held = new EventEmitter();
  const inputs = vi.fn(async () => {
    await once(held, "release");
    return ["open-dough"];
  });
  const read = vi.fn(() => Promise.resolve(makeMe.aMachineAnswer.please()));
  const sessions = machine(read, inputs);
  const viewer = sessions.peer();
  expect(inputs).toHaveBeenCalledOnce();
  viewer.leave();
  held.emit("release");
  await vi.advanceTimersByTimeAsync(0);
  expect(read).not.toHaveBeenCalled();
  expect(viewer.notices).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});
