import { createElement } from "react";
import { flushSync } from "react-dom";
import { expect, onTestFinished, test, vi, type Mock } from "vitest";
import { page } from "vitest/browser";
import { useMachineOverview } from "../../src/machineOverview.ts";
import { machineSessionsSilenceMs } from "../../src/machineOverviewSchedule.ts";
import {
  authenticatedMachineReads,
  type MachineReadSource,
} from "../../src/machineReadSource.ts";
import type {
  MachineSessionsNotice,
  MachineSessionsRead,
} from "../../src/machineSessionsRevision.ts";
import type { PublishedSource } from "../../src/publishedSource.ts";
import { noHistory } from "../../src/sessionHistory.ts";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { controlledRevisionDelivery } from "../observation/revision-stream-delivery-supply.ts";
import {
  execution,
  markedExecution,
  mountSessionCards,
  sessionsReading,
  workingSession,
} from "./session-card-mount.ts";
import { pageOpened } from "./page-opening-reads.ts";
import { cardSession } from "./session-card-page.ts";

// The overview retires the previous signal before scheduling its next read.
async function waitForOverviewReadToRetire(
  read: Mock<MachineReadSource["readSessionsSince"]>,
) {
  const signal = read.mock.lastCall?.[1];
  await expect.poll(() => signal?.aborted).toBe(true);
}

test("equal session confirmations pause overview reads, but Git frames cannot conceal session silence", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const delivery = controlledRevisionDelivery();
  const working = workingSession(execution);
  const read = vi
    .fn<MachineReadSource["readSessionsSince"]>()
    .mockResolvedValueOnce(sessionsReading("held", working))
    .mockResolvedValueOnce(sessionsReading("held", working))
    .mockResolvedValueOnce(undefined)
    .mockResolvedValue({ unchanged: true, revision: "held" });
  await mountSessionCards({
    machineReads: { readSessionsSince: read },
    subscribeRevision: delivery.subscribeRevision,
  });
  const { reads } = cardSession();
  await reads("Working");
  await pageOpened(read);
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  const callbacks = delivery.subscriptions[0]?.handlers;
  if (callbacks === undefined) throw new Error("Missing stream callbacks");

  const confirmGit = () => {
    callbacks.onSample({ revision: "a".repeat(40), heads: new Map() });
  };
  const confirmSessions = () => {
    // Commit the notice before the fake clock can fire the old read timer.
    flushSync(() => callbacks.onSessionsRevision?.("held"));
  };
  confirmSessions();
  vi.advanceTimersByTime(checkIntervalMs);
  expect(read).toHaveBeenCalledTimes(0);
  confirmGit();
  const sessionConfirmedAt = Date.now();
  confirmSessions();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  confirmGit();
  await vi.advanceTimersByTimeAsync(
    sessionConfirmedAt + machineSessionsSilenceMs - Date.now() - 1,
  );
  expect(read).toHaveBeenCalledTimes(0);
  await vi.advanceTimersByTimeAsync(1);
  await expect.poll(() => read).toHaveBeenCalledTimes(1);
  expect(read.mock.lastCall?.[0]).toBe("held");
  await waitForOverviewReadToRetire(read);
  await reads("Working");

  confirmGit();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => read).toHaveBeenCalledTimes(2);
  expect(read.mock.lastCall?.[0]).toBe("held");
  await waitForOverviewReadToRetire(read);
  confirmSessions();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(read).toHaveBeenCalledTimes(2);
});

test("failed reconciliation keeps the row and retries by its held revision despite a live stream", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const delivery = controlledRevisionDelivery();
  const read = vi
    .fn<MachineReadSource["readSessionsSince"]>()
    .mockResolvedValueOnce(sessionsReading("held", workingSession(execution)))
    .mockResolvedValueOnce(sessionsReading("held", workingSession(execution)))
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(sessionsReading("new"));
  await mountSessionCards({
    machineReads: { readSessionsSince: read },
    subscribeRevision: delivery.subscribeRevision,
  });
  const { entry, reads } = cardSession();
  await reads("Working");
  await pageOpened(read);
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  const stream = delivery.subscriptions[0];
  stream?.handlers.onSessionsRevision?.("new");
  await expect.poll(() => read).toHaveBeenCalledTimes(1);
  await waitForOverviewReadToRetire(read);
  await reads("Working");
  stream?.handlers.onSessionsRevision?.("new");
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => read).toHaveBeenCalledTimes(2);
  expect(read.mock.lastCall?.[0]).toBe("held");
  expect(stream?.close).not.toHaveBeenCalled();
  await expect.element(entry).not.toBeInTheDocument();
});

test("an older overview cannot undo a confirmed Mark as done while its follow-up is pending", async () => {
  const delivery = controlledRevisionDelivery();
  const working = workingSession(execution);
  let answer: (value: MachineSessionsRead) => void = () => {
    throw new Error("Missing delayed answer");
  };
  const held = new Promise<MachineSessionsRead>((resolve) => {
    answer = resolve;
  });
  const read = vi
    .fn<MachineReadSource["readSessionsSince"]>()
    .mockResolvedValueOnce(sessionsReading("working", working))
    .mockResolvedValueOnce(sessionsReading("working", working))
    .mockReturnValueOnce(held)
    .mockImplementation(() => new Promise(() => undefined));
  await mountSessionCards({
    machineReads: { readSessionsSince: read },
    markDone: () => Promise.resolve(markedExecution()),
    subscribeRevision: delivery.subscribeRevision,
  });
  const session = cardSession();
  await session.reads("Working");
  await pageOpened(read);
  await expect.poll(() => delivery.subscriptions).toHaveLength(1);
  delivery.subscriptions[0]?.handlers.onSessionsRevision?.("older-read");
  await expect.poll(() => read).toHaveBeenCalledTimes(1);
  await (await session.askToMarkDone()).click();
  await expect.element(session.entry).not.toBeInTheDocument();

  answer(sessionsReading("old-working", working));
  await expect.poll(() => read).toHaveBeenCalledTimes(2);
  expect(read.mock.lastCall?.[0]).toBeUndefined();
  await expect.element(session.entry).not.toBeInTheDocument();
});

test("a notice arriving during the fresh Host read waits for that read before reconciling", async () => {
  const stream = new AbortController();
  let answerFresh: (value: MachineSessionsRead) => void = () => {
    throw new Error("Missing fresh answer");
  };
  const fresh = new Promise<MachineSessionsRead>((resolve) => {
    answerFresh = resolve;
  });
  const read = vi
    .fn<MachineReadSource["readSessionsSince"]>()
    .mockResolvedValueOnce(sessionsReading("old"))
    .mockReturnValueOnce(fresh)
    .mockResolvedValueOnce(sessionsReading("newer"));
  const machine = { ...authenticatedMachineReads, readSessionsSince: read };
  const projects: readonly PublishedSource[] = [];
  function Overview({ notice }: { notice?: MachineSessionsNotice }) {
    const { rereadOffers, sessions } = useMachineOverview(
      projects,
      machine,
      notice,
    );
    return createElement(
      "button",
      { onClick: rereadOffers },
      String(sessions.answeredAsk),
    );
  }
  const { rerender } = await mountComponent(createElement(Overview));
  const switchHost = page.getByRole("button");
  await expect.element(switchHost).toHaveTextContent("1");
  await switchHost.click();
  await expect.poll(() => read).toHaveBeenCalledTimes(2);
  const freshSignal = read.mock.lastCall?.[1];
  expect(read.mock.lastCall?.[2]).toEqual({
    fresh: true,
    history: noHistory,
  });

  rerender(
    createElement(Overview, {
      notice: {
        signal: stream.signal,
        receivedAt: Date.now(),
        revision: "newer",
      },
    }),
  );
  expect(freshSignal?.aborted).toBe(false);
  answerFresh(sessionsReading("fresh"));
  await expect.element(switchHost).toHaveTextContent("3");
  expect(read.mock.calls.map(([held, , options]) => [held, options])).toEqual([
    [undefined, { history: noHistory }],
    ["old", { fresh: true, history: noHistory }],
    ["fresh", { history: noHistory }],
  ]);
});
