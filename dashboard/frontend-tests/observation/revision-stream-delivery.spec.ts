// Revision delivery enters through a typed subscription beside checkRevision.
// The production stream scheduler owns watch, silence, reopen, and close.
import { expect, test, vi } from "vitest";
import { ReadProblem } from "../../src/readProblem.ts";
import { revisionStreamSilenceMs } from "../../src/revisionStreamSchedule.ts";
import {
  checkIntervalMs,
  controlledRevisionDelivery,
  imposeStandingLimitSeconds,
  mountRevisionDelivery,
  nextRevision,
  onDeliveryClock,
  shownRevision,
} from "./revision-stream-delivery-supply.ts";

test("successive samples of a new revision ask its pin once on the open subscription", async () => {
  onDeliveryClock();
  const control = controlledRevisionDelivery();
  const mounted = await mountRevisionDelivery({
    ...control,
    delivery: "stream",
  });
  await expect.poll(() => control.subscriptions.length).toBe(1);
  expect(control.subscriptions[0]?.close).not.toHaveBeenCalled();

  const sample = { revision: nextRevision, heads: new Map() };
  control.deliverSample(0, sample);
  control.deliverSample(0, sample);
  expect(mounted.changed).toEqual([nextRevision]);
  expect(mounted.received).toBe(2);
  expect(control.subscriptions[0]?.close).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(control.subscriptions.length).toBe(1);
});

test("a sample asked before the shown pin cannot replace it", async () => {
  const now = onDeliveryClock();
  const older = new Date(now - 1000).toISOString();
  const control = controlledRevisionDelivery();
  const mounted = await mountRevisionDelivery({
    ...control,
    delivery: "stream",
    shownRefAskedAt: new Date(now).toISOString(),
  });
  await expect.poll(() => control.subscriptions.length).toBe(1);
  control.deliverSample(0, {
    revision: nextRevision,
    heads: new Map(),
    confirmation: { askedAt: older, confirmedAt: older },
  });
  expect(mounted.received).toBe(1);
  expect(mounted.changed).toEqual([]);
});

test("an unanswered loss reopens at the pace and reports at the silence bound from observation start; an answered loss reports at once", async () => {
  onDeliveryClock();
  const control = controlledRevisionDelivery();
  const mounted = await mountRevisionDelivery({
    ...control,
    delivery: "stream",
  });
  await expect.poll(() => control.subscriptions.length).toBe(1);

  control.deliverLoss(0);
  expect(mounted.lost).toBe(1);
  expect(mounted.failed).toEqual([]);
  expect(control.subscriptions[0]?.close).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(checkIntervalMs - 1);
  expect(control.subscriptions.length).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(control.subscriptions.length).toBe(2);

  // The bound runs from the observation start, the first open.
  const silenceAt =
    (control.subscriptions[0]?.openedAt ?? 0) + revisionStreamSilenceMs;
  await vi.advanceTimersByTimeAsync(silenceAt - 1 - Date.now());
  expect(mounted.failed).toEqual([]);
  await vi.advanceTimersByTimeAsync(1);
  expect(mounted.failed).toHaveLength(1);
  expect(mounted.failed[0]).toBeInstanceOf(ReadProblem);
  expect(control.subscriptions[1]?.close).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  expect(control.subscriptions.length).toBe(3);
  control.deliverSample(2, { revision: shownRevision, heads: new Map() });
  expect(mounted.unchanged).toBe(1);
  control.deliverLoss(2);
  expect(mounted.failed).toHaveLength(2);
});

test("departure closes the held subscription", async () => {
  onDeliveryClock();
  const control = controlledRevisionDelivery();
  const mounted = await mountRevisionDelivery({
    ...control,
    delivery: "stream",
  });
  await expect.poll(() => control.subscriptions.length).toBe(1);
  mounted.depart();
  await expect
    .poll(() => control.subscriptions[0]?.close.mock.calls.length ?? 0)
    .toBe(1);
});

test("a GitHub wait leaves the revision subscription open", async () => {
  onDeliveryClock();
  imposeStandingLimitSeconds(30);
  const control = controlledRevisionDelivery();
  const mounted = await mountRevisionDelivery({
    ...control,
    delivery: "stream",
  });
  await expect.poll(() => control.subscriptions.length).toBe(1);
  imposeStandingLimitSeconds(60);
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  control.deliverSample(0, { revision: shownRevision, heads: new Map() });
  expect(mounted.unchanged).toBe(1);
  expect(control.subscriptions[0]?.close).not.toHaveBeenCalled();
  expect(control.subscriptions.length).toBe(1);
});
